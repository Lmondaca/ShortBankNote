import { Injectable } from '@angular/core';

/**
 * Encripta (hashea) contraseñas con PBKDF2-SHA256 usando la Web Crypto API,
 * disponible tanto en el navegador como en el WebView de Android/iOS.
 *
 * Cada hash usa una sal aleatoria propia, así dos usuarios con la misma
 * contraseña obtienen hashes distintos. El resultado se guarda como texto:
 *
 *   pbkdf2$<iteraciones>$<sal en base64>$<hash en base64>
 *
 * (unos 90 caracteres). Guardar las iteraciones en el propio valor permite
 * subirlas en el futuro sin invalidar los hashes ya guardados.
 */
@Injectable({
  providedIn: 'root'
})
export class CryptoService {

  private static readonly ALGORITMO = 'pbkdf2';
  private static readonly ITERACIONES = 210000;
  private static readonly LARGO_SAL_BYTES = 16;
  private static readonly LARGO_HASH_BITS = 256;

  async hashearContrasena(contrasena: string): Promise<string> {
    const sal = crypto.getRandomValues(new Uint8Array(CryptoService.LARGO_SAL_BYTES));
    const hash = await this.derivar(contrasena, sal, CryptoService.ITERACIONES);

    return [
      CryptoService.ALGORITMO,
      CryptoService.ITERACIONES,
      this.aBase64(sal),
      this.aBase64(hash)
    ].join('$');
  }

  async verificarContrasena(contrasena: string, hashGuardado: string): Promise<boolean> {
    const partes = hashGuardado.split('$');
    if (partes.length !== 4 || partes[0] !== CryptoService.ALGORITMO) {
      return false;
    }

    const iteraciones = Number(partes[1]);
    if (!Number.isInteger(iteraciones) || iteraciones <= 0) {
      return false;
    }

    let sal: Uint8Array;
    let hashEsperado: Uint8Array;
    try {
      sal = this.desdeBase64(partes[2]);
      hashEsperado = this.desdeBase64(partes[3]);
    } catch {
      return false;
    }

    const hashCalculado = await this.derivar(contrasena, sal, iteraciones);
    return this.igualesTiempoConstante(hashCalculado, hashEsperado);
  }

  private async derivar(contrasena: string, sal: Uint8Array, iteraciones: number): Promise<Uint8Array> {
    const clave = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(contrasena),
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: sal as BufferSource, iterations: iteraciones },
      clave,
      CryptoService.LARGO_HASH_BITS
    );

    return new Uint8Array(bits);
  }

  // Compara todos los bytes aunque encuentre una diferencia, para no filtrar
  // por el tiempo de respuesta cuántos bytes coinciden.
  private igualesTiempoConstante(a: Uint8Array, b: Uint8Array): boolean {
    if (a.length !== b.length) {
      return false;
    }
    let diferencia = 0;
    for (let i = 0; i < a.length; i++) {
      diferencia |= a[i] ^ b[i];
    }
    return diferencia === 0;
  }

  private aBase64(bytes: Uint8Array): string {
    let binario = '';
    bytes.forEach(b => binario += String.fromCharCode(b));
    return btoa(binario);
  }

  private desdeBase64(texto: string): Uint8Array {
    const binario = atob(texto);
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i++) {
      bytes[i] = binario.charCodeAt(i);
    }
    return bytes;
  }
}
