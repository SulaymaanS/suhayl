import { ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { Page } from './Page';
import { star } from './polar';

/** An area that is not built yet says plainly what it will hold. */
function Coming({ title, summary, parts, children }: Props) {
  return (
    <Page title={title} kind="area">
      <div className="body coming">
        <p className="summary">{summary}</p>
        <p className="soon">En préparation : cette rubrique arrive dans une prochaine version.</p>
        <ul className="parts">
          {parts.map(([name, detail]) => (
            <li key={name}>
              <svg className="mark" viewBox="-10 -10 20 20" aria-hidden="true">
                <path d={star(8)} />
              </svg>
              <span className="name">
                {name}
                <small>{detail}</small>
              </span>
            </li>
          ))}
        </ul>
        {children}
      </div>
    </Page>
  );
}

interface Props {
  title: string;
  summary: string;
  parts: readonly (readonly [name: string, detail: string])[];
  children?: ReactNode;
}

export const Coran = () => (
  <Coming
    title="Coran"
    summary="Lire et écouter le Coran, même sans connexion."
    parts={[
      ['Lecture', 'Un texte pris tel quel d’une source reconnue, et vérifié automatiquement.'],
      ['Tajwid', 'Les règles de récitation en couleurs, avec leur explication.'],
      ['Écoute', 'La récitation verset par verset.'],
    ]}
  />
);

export const Fatwa = () => (
  <Coming
    title="Fatwa"
    summary="Poser une question et retrouver ce que les savants ont répondu."
    parts={[
      ['Question', 'Une intelligence artificielle comprend la question et cherche dans les livres.'],
      ['Sources', 'Chaque réponse montre le savant, le livre et le passage. Sans source, pas de réponse.'],
      ['Limites', 'L’outil ne donne jamais son propre avis. Pour un cas personnel, consultez un savant.'],
    ]}
  >
    <p className="hint">Cette rubrique aura besoin d’une connexion, contrairement au reste de l’application.</p>
  </Coming>
);

export const Invocations = () => (
  <Coming
    title="Invocations"
    summary="Les invocations authentiques du matin, du soir et de chaque moment."
    parts={[
      ['Par moment', 'Matin, soir, coucher, après la prière, voyage.'],
      ['Compteur', 'Les répétitions se comptent d’un toucher.'],
      ['Référence', 'Chaque invocation indique le hadith dont elle vient.'],
    ]}
  />
);

export const Takwin = () => (
  <Coming
    title="Takwin"
    summary="Se former pas à pas, avec un suivi de son avancement."
    parts={[
      ['Apprendre à lire', 'De l’alphabet à la lecture du Coran, en 2 ou 3 mois au choix.'],
      ['Programme Takwin', 'Les livres de chaque étape, dans l’ordre du programme.'],
      ['Avancement', 'Les leçons terminées et la prochaine à étudier, gardées sur le téléphone.'],
    ]}
  >
    <a className="row" href="https://takw.in" target="_blank" rel="noreferrer">
      <ExternalLink size={20} aria-hidden="true" />
      Voir le programme d’origine sur takw.in
    </a>
  </Coming>
);
