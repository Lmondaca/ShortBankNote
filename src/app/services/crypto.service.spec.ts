import { TestBed } from '@angular/core/testing';
import { CryptoService } from './crypto.service';

describe('CryptoService', () => {
  let service: CryptoService;
  const CONTRASENA = 'clave123!';

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CryptoService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('hashearContrasena', () => {
    it('no devuelve la contraseña en texto plano', async () => {
      const hash = await service.hashearContrasena(CONTRASENA);

      expect(hash).not.toContain(CONTRASENA);
    });

    it('usa el formato pbkdf2$iteraciones$sal$hash', async () => {
      const hash = await service.hashearContrasena(CONTRASENA);
      const partes = hash.split('$');

      expect(partes.length).toBe(4);
      expect(partes[0]).toBe('pbkdf2');
      expect(Number(partes[1])).toBeGreaterThan(0);
      expect(atob(partes[2]).length).toBe(16);
      expect(atob(partes[3]).length).toBe(32);
    });

    it('genera hashes distintos para la misma contraseña (sal aleatoria)', async () => {
      const hash1 = await service.hashearContrasena(CONTRASENA);
      const hash2 = await service.hashearContrasena(CONTRASENA);

      expect(hash1).not.toBe(hash2);
    });

    it('cabe holgadamente en la columna TEXT (menos de 128 caracteres)', async () => {
      const hash = await service.hashearContrasena('una contraseña bastante más larga que lo normal 😀');

      expect(hash.length).toBeLessThan(128);
    });
  });

  describe('verificarContrasena', () => {
    it('es true con la contraseña correcta', async () => {
      const hash = await service.hashearContrasena(CONTRASENA);

      expect(await service.verificarContrasena(CONTRASENA, hash)).toBeTrue();
    });

    it('es false con una contraseña incorrecta', async () => {
      const hash = await service.hashearContrasena(CONTRASENA);

      expect(await service.verificarContrasena('clave123?', hash)).toBeFalse();
    });

    it('distingue mayúsculas de minúsculas', async () => {
      const hash = await service.hashearContrasena('aB#4$fG_9');

      expect(await service.verificarContrasena('ab#4$fg_9', hash)).toBeFalse();
    });

    it('es false si lo guardado es la contraseña en texto plano', async () => {
      expect(await service.verificarContrasena(CONTRASENA, CONTRASENA)).toBeFalse();
    });

    it('es false si el hash guardado está mal formado', async () => {
      expect(await service.verificarContrasena(CONTRASENA, 'pbkdf2$abc$###$###')).toBeFalse();
      expect(await service.verificarContrasena(CONTRASENA, 'md5$1$AAAA$AAAA')).toBeFalse();
      expect(await service.verificarContrasena(CONTRASENA, '')).toBeFalse();
    });
  });
});
