import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { LoginPage } from './login.page';
import { LoginPageModule } from './login.module';
import { BdService } from '../services/bd.service';
import { CryptoService } from '../services/crypto.service';
import { UsuarioService } from '../services/usuario.service';
import { AutoMoviProcesadorService } from '../services/auto-movi-procesador.service';

describe('LoginPage', () => {
  let component: LoginPage;
  let fixture: ComponentFixture<LoginPage>;
  let bdServiceSpy: jasmine.SpyObj<BdService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let procesadorSpy: jasmine.SpyObj<AutoMoviProcesadorService>;
  let usuarioService: { usuario: string };
  let alertCreateSpy: jasmine.Spy;
  let presentSpy: jasmine.Spy;
  // Se usa el CryptoService real para comprobar que el login valida contra
  // un hash PBKDF2 de verdad, igual al que guarda la página de registro.
  let cryptoService: CryptoService;

  const USUARIO = 'juanp';
  const CONTRASENA = 'clave123!';
  let hashGuardado: string;

  function setCamposValidos() {
    component.usuario = USUARIO;
    component.contrasena = CONTRASENA;
  }

  beforeAll(async () => {
    hashGuardado = await new CryptoService().hashearContrasena(CONTRASENA);
  });

  beforeEach(() => {
    bdServiceSpy = jasmine.createSpyObj('BdService', ['obtenerContrasenaHash']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    procesadorSpy = jasmine.createSpyObj('AutoMoviProcesadorService', ['procesar']);
    procesadorSpy.procesar.and.resolveTo();
    usuarioService = { usuario: '' };
    presentSpy = jasmine.createSpy('present').and.resolveTo();
    alertCreateSpy = jasmine.createSpy('create').and.resolveTo({ present: presentSpy });

    TestBed.configureTestingModule({
      imports: [LoginPageModule],
      providers: [
        { provide: BdService, useValue: bdServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: AutoMoviProcesadorService, useValue: procesadorSpy },
        { provide: UsuarioService, useValue: usuarioService },
        { provide: AlertController, useValue: { create: alertCreateSpy } }
      ]
    });
    cryptoService = TestBed.inject(CryptoService);
    fixture = TestBed.createComponent(LoginPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ingresar - validación de campos', () => {
    it('no consulta la BD si el usuario no es válido', async () => {
      setCamposValidos();
      component.usuario = 'ab';

      await component.ingresar();

      expect(bdServiceSpy.obtenerContrasenaHash).not.toHaveBeenCalled();
    });

    it('no consulta la BD si la contraseña tiene menos de 9 caracteres', async () => {
      setCamposValidos();
      component.contrasena = '12345678';

      await component.ingresar();

      expect(bdServiceSpy.obtenerContrasenaHash).not.toHaveBeenCalled();
    });
  });

  describe('ingresar - contraseña encriptada', () => {
    it('ingresa y navega a /home cuando la contraseña coincide con el hash guardado', async () => {
      setCamposValidos();
      bdServiceSpy.obtenerContrasenaHash.and.resolveTo(hashGuardado);
      spyOn(cryptoService, 'verificarContrasena').and.callThrough();

      await component.ingresar();

      expect(bdServiceSpy.obtenerContrasenaHash).toHaveBeenCalledWith(USUARIO);
      expect(cryptoService.verificarContrasena).toHaveBeenCalledWith(CONTRASENA, hashGuardado);
      expect(usuarioService.usuario).toBe(USUARIO);
      expect(procesadorSpy.procesar).toHaveBeenCalledWith(USUARIO);
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/home'], { replaceUrl: true });
      expect(alertCreateSpy).not.toHaveBeenCalled();
    });

    it('muestra "Usuario o contraseña incorrectos." si la contraseña no coincide con el hash', async () => {
      setCamposValidos();
      component.contrasena = 'otraClave9';
      bdServiceSpy.obtenerContrasenaHash.and.resolveTo(hashGuardado);

      await component.ingresar();

      expect(alertCreateSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ message: 'Usuario o contraseña incorrectos.' })
      );
      expect(usuarioService.usuario).toBe('');
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('rechaza el ingreso si lo guardado es la contraseña en texto plano', async () => {
      setCamposValidos();
      bdServiceSpy.obtenerContrasenaHash.and.resolveTo(CONTRASENA);

      await component.ingresar();

      expect(alertCreateSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ message: 'Usuario o contraseña incorrectos.' })
      );
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('muestra "Usuario o contraseña incorrectos." si el usuario no existe, sin verificar hash', async () => {
      setCamposValidos();
      bdServiceSpy.obtenerContrasenaHash.and.resolveTo(null);
      spyOn(cryptoService, 'verificarContrasena').and.callThrough();

      await component.ingresar();

      expect(cryptoService.verificarContrasena).not.toHaveBeenCalled();
      expect(alertCreateSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ message: 'Usuario o contraseña incorrectos.' })
      );
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('muestra "No se pudo validar el usuario." si falla la BD', async () => {
      setCamposValidos();
      bdServiceSpy.obtenerContrasenaHash.and.rejectWith(new Error('SQLite no disponible'));

      await component.ingresar();

      expect(alertCreateSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ message: 'No se pudo validar el usuario.' })
      );
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('ingresa aunque falle el procesamiento de movimientos automáticos', async () => {
      setCamposValidos();
      bdServiceSpy.obtenerContrasenaHash.and.resolveTo(hashGuardado);
      procesadorSpy.procesar.and.rejectWith(new Error('fallo'));

      await component.ingresar();

      expect(routerSpy.navigate).toHaveBeenCalledWith(['/home'], { replaceUrl: true });
    });
  });

  it('irRegistro navega a /registro', () => {
    component.irRegistro();

    expect(routerSpy.navigate).toHaveBeenCalledWith(['/registro']);
  });
});
