import { Component, OnInit } from '@angular/core';
import { AlertController } from '@ionic/angular';
import { Router } from '@angular/router';
import { UsuarioService } from '../services/usuario.service';
import { BdService } from '../services/bd.service';
import { CryptoService } from '../services/crypto.service';
import { AutoMoviProcesadorService } from '../services/auto-movi-procesador.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false,
})
export class LoginPage implements OnInit {

  usuario = '';
  contrasena = '';

  private readonly usuarioPattern = /^[a-zA-Z0-9]{3,8}$/;
  private readonly contrasenaPattern = /^.{9,}$/;

  constructor(
    private router: Router,
    private usuarioService: UsuarioService,
    private alertController: AlertController,
    private bdService: BdService,
    private autoMoviProcesadorService: AutoMoviProcesadorService,
    private cryptoService: CryptoService
  ) { }

  ngOnInit() {
  }

  async ingresar() {
    if (!this.usuarioPattern.test(this.usuario) || !this.contrasenaPattern.test(this.contrasena)) {
      return;
    }

    try {
      const contrasenaHash = await this.bdService.obtenerContrasenaHash(this.usuario);
      const credencialesValidas = contrasenaHash !== null &&
        await this.cryptoService.verificarContrasena(this.contrasena, contrasenaHash);

      if (!credencialesValidas) {
        const alert = await this.alertController.create({
          header: 'Error',
          message: 'Usuario o contraseña incorrectos.',
          buttons: ['OK']
        });
        await alert.present();
        return;
      }

      this.usuarioService.usuario = this.usuario;

      try {
        await this.autoMoviProcesadorService.procesar(this.usuario);
      } catch (error) {
        // Si falla la generación automática no debe bloquear el ingreso del usuario.
      }
      
      this.router.navigate(['/home'], { replaceUrl: true });

    } catch (error) {
      const alert = await this.alertController.create({
        header: 'Error',
        message: 'No se pudo validar el usuario.',
        buttons: ['OK']
      });
      await alert.present();
    }
  }

  irRegistro() {
    this.router.navigate(['/registro']);
  }

}
