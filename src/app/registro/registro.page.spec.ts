import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { RegistroPage } from './registro.page';
import { RegistroPageModule } from './registro.module';
import { BdService } from '../services/bd.service';
import { CryptoService } from '../services/crypto.service';

describe('RegistroPage', () => {
  let component: RegistroPage;
  let fixture: ComponentFixture<RegistroPage>;
  let bdServiceSpy: jasmine.SpyObj<BdService>;
  let cryptoServiceSpy: jasmine.SpyObj<CryptoService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let alertCreateSpy: jasmine.Spy;
  let presentSpy: jasmine.Spy;

  // Campos que cumplen todas las reglas de RegistroPage (usuario: 3-8
  // alfanuméricos, contraseña: 9 o más caracteres de cualquier símbolo,
  // confirmación igual a la contraseña).
  const CONTRASENA_VALIDA = 'clave123!';
  // El spy de CryptoService devuelve un hash predecible para poder comprobar
  // que se guarda el hash y no la contraseña en texto plano.
  const hashDe = (contrasena: string) => `hash(${contrasena})`;

  function setCamposValidos() {
    component.nombre = 'Juan';
    component.apellido = 'Perez';
    component.usuario = 'juanp';
    component.contrasena = CONTRASENA_VALIDA;
    component.confirmarContrasena = CONTRASENA_VALIDA;
  }

  beforeEach(() => {
    bdServiceSpy = jasmine.createSpyObj('BdService', ['guardarUsuario']);
    cryptoServiceSpy = jasmine.createSpyObj('CryptoService', ['hashearContrasena']);
    cryptoServiceSpy.hashearContrasena.and.callFake(async (c: string) => hashDe(c));
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    presentSpy = jasmine.createSpy('present').and.resolveTo();
    alertCreateSpy = jasmine.createSpy('create').and.resolveTo({ present: presentSpy });

    TestBed.configureTestingModule({
      imports: [RegistroPageModule],
      providers: [
        { provide: BdService, useValue: bdServiceSpy },
        { provide: CryptoService, useValue: cryptoServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: AlertController, useValue: { create: alertCreateSpy } }
      ]
    });
    fixture = TestBed.createComponent(RegistroPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('contrasenasNoCoinciden', () => {
    it('es false cuando aún no se ha escrito la confirmación', () => {
      component.contrasena = '1234';
      component.confirmarContrasena = '';
      expect(component.contrasenasNoCoinciden).toBeFalse();
    });

    it('es true cuando la confirmación no coincide con la contraseña', () => {
      component.contrasena = '1234';
      component.confirmarContrasena = '4321';
      expect(component.contrasenasNoCoinciden).toBeTrue();
    });

    it('es false cuando la confirmación coincide con la contraseña', () => {
      component.contrasena = '1234';
      component.confirmarContrasena = '1234';
      expect(component.contrasenasNoCoinciden).toBeFalse();
    });
  });

  describe('registrar - validación de campos', () => {

    it('no registra si falta el nombre', async () => {
      setCamposValidos();
      component.nombre = '';

      await component.registrar();

      expect(bdServiceSpy.guardarUsuario).not.toHaveBeenCalled();
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('no registra si falta el apellido', async () => {
      setCamposValidos();
      component.apellido = '';

      await component.registrar();

      expect(bdServiceSpy.guardarUsuario).not.toHaveBeenCalled();
    });

    it('no registra si el usuario tiene menos de 3 caracteres', async () => {
      setCamposValidos();
      component.usuario = 'ab';

      await component.registrar();

      expect(bdServiceSpy.guardarUsuario).not.toHaveBeenCalled();
    });

    it('no registra si el usuario tiene más de 8 caracteres', async () => {
      setCamposValidos();
      component.usuario = 'abcdefghi';

      await component.registrar();

      expect(bdServiceSpy.guardarUsuario).not.toHaveBeenCalled();
    });

    it('no registra si el usuario contiene caracteres no alfanuméricos', async () => {
      setCamposValidos();
      component.usuario = 'juan_p';

      await component.registrar();

      expect(bdServiceSpy.guardarUsuario).not.toHaveBeenCalled();
    });

    it('no registra si la contraseña tiene menos de 9 caracteres', async () => {
      setCamposValidos();
      component.contrasena = '12345678';
      component.confirmarContrasena = '12345678';

      await component.registrar();

      expect(bdServiceSpy.guardarUsuario).not.toHaveBeenCalled();
    });

    it('registra con una contraseña de 9 caracteres con letras y símbolos', async () => {
      setCamposValidos();
      component.contrasena = 'aB#4$fG_9';
      component.confirmarContrasena = 'aB#4$fG_9';
      bdServiceSpy.guardarUsuario.and.resolveTo();

      await component.registrar();

      expect(cryptoServiceSpy.hashearContrasena).toHaveBeenCalledWith('aB#4$fG_9');
      expect(bdServiceSpy.guardarUsuario).toHaveBeenCalledWith(
        jasmine.objectContaining({ contrasena: hashDe('aB#4$fG_9') })
      );
    });

    it('no registra si la confirmación de contraseña no coincide', async () => {
      setCamposValidos();
      component.confirmarContrasena = 'otraClave9';

      await component.registrar();

      expect(bdServiceSpy.guardarUsuario).not.toHaveBeenCalled();
    });

    it('registra al usuario y navega a /login cuando todos los campos son válidos', async () => {
      setCamposValidos();
      bdServiceSpy.guardarUsuario.and.resolveTo();

      await component.registrar();

      expect(bdServiceSpy.guardarUsuario).toHaveBeenCalledWith({
        nombre: 'Juan',
        apellido: 'Perez',
        usuario: 'juanp',
        contrasena: hashDe(CONTRASENA_VALIDA)
      });
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('encripta la contraseña y nunca guarda el texto plano', async () => {
      setCamposValidos();
      bdServiceSpy.guardarUsuario.and.resolveTo();

      await component.registrar();

      expect(cryptoServiceSpy.hashearContrasena).toHaveBeenCalledOnceWith(CONTRASENA_VALIDA);
      const guardado = bdServiceSpy.guardarUsuario.calls.mostRecent().args[0];
      expect(guardado.contrasena).not.toBe(CONTRASENA_VALIDA);
    });

    it('no encripta ni guarda si la validación falla', async () => {
      setCamposValidos();
      component.confirmarContrasena = 'otraClave9';

      await component.registrar();

      expect(cryptoServiceSpy.hashearContrasena).not.toHaveBeenCalled();
      expect(bdServiceSpy.guardarUsuario).not.toHaveBeenCalled();
    });

    it('muestra una alerta y no guarda si falla la encriptación', async () => {
      setCamposValidos();
      cryptoServiceSpy.hashearContrasena.and.rejectWith(new Error('crypto no disponible'));

      await component.registrar();

      expect(bdServiceSpy.guardarUsuario).not.toHaveBeenCalled();
      expect(presentSpy).toHaveBeenCalled();
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('muestra una alerta y no navega si el usuario ya existe', async () => {
      setCamposValidos();
      bdServiceSpy.guardarUsuario.and.rejectWith(new Error('usuario duplicado'));

      await component.registrar();

      expect(alertCreateSpy).toHaveBeenCalled();
      expect(presentSpy).toHaveBeenCalled();
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });
  });
});
