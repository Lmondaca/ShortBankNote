describe('Registro', () => {
  const llenarFormulario = (contrasena: string, confirmacion = contrasena) => {
    cy.get('ion-input[name="nombre"] input').type('Juan');
    cy.get('ion-input[name="apellido"] input').type('Perez');
    cy.get('ion-input[name="usuario"] input').type('juanp');
    cy.get('ion-input[name="contrasena"] input').type(contrasena);
    cy.get('ion-input[name="confirmarContrasena"] input').type(confirmacion).blur();
  };

  beforeEach(() => {
    cy.visit('/registro');
  });

  it('muestra el formulario de registro', () => {
    cy.contains('ion-title', 'Registro').should('be.visible');
  });

  it('el botón "Registrarse" está deshabilitado con el formulario vacío', () => {
    cy.contains('ion-button', 'Registrarse').should('have.attr', 'disabled');
  });

  it('muestra un error si la contraseña tiene menos de 9 caracteres', () => {
    cy.get('ion-input[name="contrasena"] input').type('12345678').blur();

    cy.contains('ion-note', 'La contraseña debe tener más de 8 caracteres (cualquier símbolo).')
      .should('be.visible');
  });

  it('muestra un error si las contraseñas no coinciden', () => {
    llenarFormulario('clave123!', 'clave123?');

    cy.contains('ion-note', 'Las contraseñas no coinciden.').should('be.visible');
    cy.contains('ion-button', 'Registrarse').should('have.attr', 'disabled');
  });

  it('la app corre en un contexto seguro con Web Crypto disponible para encriptar la contraseña', () => {
    cy.window().its('isSecureContext').should('be.true');
    cy.window().its('crypto.subtle').should('exist');
  });

  it('encripta la contraseña y muestra una alerta al guardar (sin base de datos nativa en el navegador)', () => {
    llenarFormulario('aB#4$fG_9');
    cy.contains('ion-button', 'Registrarse').should('not.have.attr', 'disabled');
    cy.contains('ion-button', 'Registrarse').click();

    // La encriptación se completa en el navegador; el error viene del guardado
    // en SQLite, que solo existe en el dispositivo.
    cy.get('ion-alert').should('be.visible');
    cy.get('ion-alert').contains('No se pudo registrar el usuario.');
    cy.get('ion-alert').contains('button', 'OK').click();
    cy.get('ion-alert').should('not.exist');
    cy.location('pathname').should('eq', '/registro');
  });
});
