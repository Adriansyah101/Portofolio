import PageHeader from "../components/PageHeader.jsx";
import Contact from "../sections/Contact.jsx";
import { Icon, ExternalIcon } from "../components/Icons.jsx";
import { githubUser, links, resume, ui } from "../constants/index.js";
import { useLocalized } from "../context/LanguageContext.jsx";
import { usePageTitle } from "../utils/hooks.js";

/**
 * `/contact`: the Gmail card and the contact details (GitHub profile,
 * location, the roles and collaborations I am open to) beside the warm 3D
 * desk scene. Project repositories live on `/projects` and in the case
 * studies, not here.
 */
const ContactPage = () => {
  const { contact: text } = useLocalized(ui);
  const { location } = useLocalized(resume);
  usePageTitle(text.pageTitle);

  return (
    <div className="page-shell page-enter">
      <div className="page-frame">
        <Contact intro={<PageHeader eyebrow={text.eyebrow} title={text.title} description={text.description} />}>
          <section aria-labelledby="details-title" className="contact-details card-border">
            <h2 id="details-title" className="sr-only">
              {text.details.title}
            </h2>
            <dl className="contact-details-grid">
              <div className="contact-detail">
                <span className="contact-detail-icon" aria-hidden="true">
                  <Icon name="github" className="size-4" />
                </span>
                <div className="min-w-0">
                  <dt className="contact-detail-label">{text.details.github}</dt>
                  <dd>
                    <a href={links.githubProfile} target="_blank" rel="noopener noreferrer" className="contact-detail-link group">
                      <span>github.com/{githubUser}</span>
                      <ExternalIcon className="size-3.5 flex-none text-blue-50 transition-colors group-hover:text-accent-cyan" />
                    </a>
                  </dd>
                </div>
              </div>
              <div className="contact-detail">
                <span className="contact-detail-icon" aria-hidden="true">
                  <Icon name="city" className="size-4" />
                </span>
                <div className="min-w-0">
                  <dt className="contact-detail-label">{text.details.location}</dt>
                  <dd className="contact-detail-value">{location}</dd>
                </div>
              </div>
              <div className="contact-detail is-wide">
                <span className="contact-detail-icon" aria-hidden="true">
                  <Icon name="server" className="size-4" />
                </span>
                <div className="min-w-0">
                  <dt className="contact-detail-label">{text.details.roles}</dt>
                  <dd className="contact-detail-value">{text.details.rolesValue}</dd>
                </div>
              </div>
            </dl>
          </section>
        </Contact>
      </div>
    </div>
  );
};

export default ContactPage;
