import type { Locale } from "../lib/paths";

export function PrivacyContent({ locale }: { locale: Locale }) {
  return (
    <article className="prose">
      <h1>{locale === "es" ? "Privacidad" : "Privacy"}</h1>
      {locale === "es" ? (
        <>
          <h2>Preferencia de apariencia</h2>
          <p>
            El sitio usa localStorage, el almacenamiento local del navegador,
            para recordar la apariencia clara u oscura. Esta preferencia no se
            envía a un servidor ni se sincroniza entre dispositivos. Al elegir
            «Sistema» en Ajustes, se elimina la preferencia guardada y se usa la
            apariencia del dispositivo.
          </p>
          <p>
            El idioma se determina por la dirección de la página. La búsqueda de
            materias se procesa en el navegador. La aplicación no registra un
            historial de exámenes consultados ni requiere una cuenta.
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
        </>
      ) : (
        <>
          <h2>Appearance preference</h2>
          <p>
            The site uses localStorage, your browser’s local storage, to
            remember light or dark appearance. This preference is not sent to a
            server or synchronized across devices. Choosing “System” in Settings
            removes the saved preference and follows your device.
          </p>
          <p>
            The page address determines the language. Course searches run in
            your browser. The application does not record a history of viewed
            exams or require an account.
          </p>
          <h2>Hosting and external services</h2>
          <p>
            The application includes no analytics, advertising, or tracking
            cookies. GitHub Pages receives requests to deliver pages, images,
            and PDFs, and may process technical data such as IP addresses under
            its{" "}
            <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
              privacy statement
            </a>
            .
          </p>
          <p>
            Telegram and GitHub links open external services with their own
            policies. Fonts are hosted with the site.
          </p>
          <h2>Removing local data</h2>
          <p>
            You can reset appearance in Settings or remove any local site data
            through your browser settings. If storage is blocked, the site
            remains usable but cannot remember the selected appearance.
          </p>
          <h2>Contact</h2>
          <p>
            For questions,{" "}
            <a href="https://t.me/eeepycar">message me on Telegram</a>. This
            independent project has no affiliation with TEC.
          </p>
        </>
      )}
    </article>
  );
}
