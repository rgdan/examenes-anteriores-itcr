import privacyContentStyles from "./privacy-content.module.css";

export function PrivacyContent() {
  return (
    <article className={`prose ${privacyContentStyles["prose"]}`}>
      <h1>Privacidad</h1>
      <h2>Preferencia de apariencia</h2>
      <p>
        El sitio usa localStorage, el almacenamiento local del navegador,
        para recordar la apariencia clara u oscura. Esta preferencia no se
        envía a un servidor ni se sincroniza entre dispositivos. Al elegir
        «Sistema» en Ajustes, se elimina la preferencia guardada y se usa la
        apariencia del dispositivo.
      </p>
      <p>
        La búsqueda de materias se procesa en el navegador. La aplicación no
        registra un historial de exámenes consultados ni requiere una cuenta.
      </p>
      <h2>Alojamiento y servicios externos</h2>
      <p>
        La aplicación no incorpora analíticas, publicidad ni cookies de
        seguimiento. GitHub Pages recibe las solicitudes necesarias para
        entregar las páginas, imágenes y PDF, y puede tratar datos técnicos,
        como la dirección IP, según su{" "}
        <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
          política de privacidad
        </a>
        .
      </p>
      <p>
        Los enlaces a Telegram y GitHub abren servicios externos con sus
        propias políticas. Las fuentes se alojan junto al sitio.
      </p>
      <h2>Eliminar datos locales</h2>
      <p>
        Además de restablecer la apariencia desde Ajustes, se puede borrar
        cualquier dato local de este sitio desde la configuración del
        navegador. Si el almacenamiento está bloqueado, el sitio sigue
        funcionando, pero no puede conservar la apariencia elegida.
      </p>
      <h2>Contacto</h2>
      <p>
        Para consultas,{" "}
        <a href="https://t.me/eeepycar">escríbeme por Telegram</a>. Este
        proyecto es independiente y no tiene asociación con el TEC.
      </p>
    </article>
  );
}
