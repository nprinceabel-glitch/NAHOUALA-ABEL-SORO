import { ChurchConfig } from '../types';
import { AppUpdateState, appUpdateService } from '../services/appUpdateService';
import { isDeveloperAppOrigin } from '../utils/appEnvironment';

export interface AppReleaseEntry {
  version: string;
  title: string;
  releaseDate: string;
  isCurrent?: boolean;
  highlights: string[];
}

export interface HelpTopicDefinition {
  id: string;
  category:
    | 'updates'
    | 'start'
    | 'stamps'
    | 'members'
    | 'cells'
    | 'treasury'
    | 'visits'
    | 'storage'
    | 'security'
    | 'faq';
  title: string;
  badge: string;
  updatedInVersion?: string;
  iconKey:
    | 'sparkles'
    | 'church'
    | 'stamp'
    | 'users'
    | 'map'
    | 'coins'
    | 'calendar'
    | 'folder'
    | 'shield'
    | 'help';
  summary: string;
  steps?: string[];
  tips?: string[];
  qa?: { q: string; a: string }[];
}

export interface PresentationSlideData {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  summary: string;
  highlights: { title: string; desc: string; iconName?: string }[];
  quote?: string;
  speakerNotes?: string;
  updatedInVersion?: string;
}

export interface VideoChapterDefinition {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  duration: number;
  iconKey: 'church' | 'users' | 'coins' | 'calendar' | 'shield' | 'crown';
  color: string;
  badge: string;
  narration: string;
  subtitles: string[];
}

export const getLiveDocumentationVersion = (updateState?: AppUpdateState): string => {
  const state = updateState || appUpdateService.getState();
  return state.latestVersion || state.currentVersion || (typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.7.2');
};

export const APP_RELEASE_HISTORY: AppReleaseEntry[] = [
  {
    version: '2.7.2',
    title: 'Moteur de Mise à Jour Network-First & Déblocage PWA Multi-Appareils',
    releaseDate: 'Novembre 2026',
    isCurrent: true,
    highlights: [
      'Mise à jour PWA Network-First : chaque ouverture connectée charge désormais directement la toute dernière version serveur sans jamais rester figée sur un ancien index.html en cache, tout en conservant le fonctionnement 100% hors-ligne.',
      'Correction du blocage mobile : suppression de l’interruption prématurée du rechargement à 600 ms et pré-chargement HTTP forcé sur Android, iPhone et ordinateur.',
      'Enregistrement Service Worker unifié (mode Dev & Production) avec updateViaCache: none et route /registerSW.js sécurisée.',
      ...(isDeveloperAppOrigin()
        ? [
            'Clé Maître Concepteur modifiable dans l’Espace Concepteur & parc mondial des appareils avec gestion des licences à distance.',
          ]
        : [
            'Parc mondial des appareils & gestion des licences à distance optimisés dans l’Espace Concepteur.',
          ]),
      'Centre WhatsApp Groupes & Diffusion (messages groupés par département ou à tous les membres + intégration de groupes existants).',
    ],
  },
  {
    version: '2.7.1',
    title: 'Déblocage Universel des Anciennes Installations & Mises à Jour PWA Fiables',
    releaseDate: 'Novembre 2026',
    highlights: [
      'Centre WhatsApp Groupes & Diffusion : envoyez des messages WhatsApp groupés par département, aux membres actifs ou à toute l’église, créez vos groupes et intégrez des groupes WhatsApp déjà existants (liens chat.whatsapp.com + export contacts .vcf).',
      'Parc Mondial des Appareils & Contrôle à Distance (Espace Concepteur) : visualisez tous les appareils ayant installé GES-E-PRO (système, navigateur, mode PWA/Web, église, statut en ligne) et pilotez leurs licences à distance en temps réel.',
      'Contrôle total des clés & licences : création, édition complète (clé, titulaire, limite d’appareils, date d’expiration, paiement), prolongation d’essai, passage Essai ↔ Perpétuel, suspension/réactivation et suppression.',
      'Serveur de mise à jour unifié (/sw.js & /dev-sw.js) et page de déblocage forcé (/api/app/update-repair) pour actualiser toute ancienne installation sans perte de données.',
      'Signatures et tampons standard par rôle collaborateur, tranches d’âge, affectation automatique aux départements et répartition des cellules par quartiers.',
      'Centre d’Aide et Présentation Officielle unifiés sous le bouton unique Aide et synchronisés automatiquement avec chaque version.',
    ],
  },
  {
    version: '2.7.0',
    title: 'Administration des Licences, Mises à Jour Fiables & Signatures Collaborateurs',
    releaseDate: 'Novembre 2026',
    highlights: [
      'Gestion complète des comptes & licences (Essai / Perpétuel) : vue de tous les comptes actifs, changement de licence, retrait/révocation et suppression définitive d’un compte ou d’un collaborateur.',
      'Moteur de mise à jour fiabilisé sur tous appareils (Android, iPhone, Windows, Mac) : actualisation propre du cache Service Worker sans blocage ni perte de données locales.',
      'Signatures & tampons numériques standard par rôle collaborateur (Trésorerie Générale, Secrétariat Général, Protocole, Gestion des Biens, Communication) avec nom de l’église et séparation stricte des documents du Pasteur.',
      'Réutilisation automatique de la signature d’un collaborateur lorsqu’elle est déjà enregistrée dans le registre des membres.',
      'Classification automatique par tranche d’âge (Enfant, Adolescent, Jeune, Adulte, Personne âgée), mention sur les fiches A4 et affectation automatique aux départements (Jeunesse, Femmes, ECODIM) selon le sexe et l’âge.',
      'Regroupement des membres par quartier d’habitation pour repérer les noyaux de fidèles et créer de nouvelles cellules de maison ciblées.',
      'Centre d’Aide et Présentation Officielle unifiés sous le bouton unique Aide et synchronisés automatiquement avec chaque version.',
    ],
  },
  {
    version: '2.6.0',
    title: 'Cartes de Baptême Sainte Cène, Scanner QR & Patrimoine',
    releaseDate: 'Octobre 2026',
    highlights: [
      'Cartes de membres et cartes de baptême Recto/Verso personnalisables avec grille d’émargement Sainte Cène (6, 12 ou 24 mois).',
      'Gestion du patrimoine et des biens de l’église (inventaire, état, prêts/locations avec bons signés).',
      'Scanner QR Code des présences aux cultes et alertes automatiques au Pasteur pour le suivi des membres absents.',
      'Synchronisation en direct Équipe du Pasteur par code communautaire unique et réception pastorale temps réel.',
    ],
  },
];

export const buildAppVersionInfo = (updateState?: AppUpdateState) => {
  const latestRelease = APP_RELEASE_HISTORY[0];
  const liveVersion = getLiveDocumentationVersion(updateState);
  return {
    currentVersion: `v${liveVersion} PRO`,
    releaseDate: latestRelease.releaseDate,
    changes: latestRelease.highlights,
  };
};

export const getDynamicHelpTopics = (updateState?: AppUpdateState, config?: ChurchConfig): HelpTopicDefinition[] => {
  const liveVersion = getLiveDocumentationVersion(updateState);
  const churchLabel = config?.churchName?.trim() || 'votre Église';
  const latestRelease = APP_RELEASE_HISTORY[0];

  return [
    {
      id: 'whats-new',
      category: 'updates',
      title: `Nouveautés & Mises à Jour (v${liveVersion} PRO)`,
      badge: `Version v${liveVersion}`,
      updatedInVersion: liveVersion,
      iconKey: 'sparkles',
      summary: `Cette documentation est automatiquement synchronisée avec GES-E-PRO v${liveVersion} (${latestRelease.releaseDate}). Retrouvez ici toutes les dernières évolutions de l'application.`,
      steps: latestRelease.highlights,
      tips: [
        'Toutes les nouveautés de chaque version sont répertoriées ici dès qu’une mise à jour de l’application est publiée.',
        'Pour appliquer une nouvelle mise à jour sur cet appareil sans perdre vos données, cliquez sur Outils → Mises à Jour & Nouveautés ou sur le bandeau de mise à jour en haut de l’écran.',
      ],
    },
    {
      id: 'quickstart',
      category: 'start',
      title: 'Démarrage Rapide : Configurer votre Église en 3 étapes',
      badge: 'Guide Essentiel',
      iconKey: 'church',
      summary: `Prenez en main GES-E-PRO v${liveVersion} en moins de 5 minutes pour ${churchLabel}.`,
      steps: [
        'Identité et cachet pastoral : Ouvrez « Paramètres » dans la barre supérieure pour définir le nom officiel de l’église, le sigle, le logo, les coordonnées et le cachet/signature du Pasteur.',
        'Enregistrement rapide des fidèles : Allez dans « Membres », cliquez sur « + Nouveau Membre » et saisissez ou dictez au microphone. La tranche d’âge et le département suggéré (ECODIM, Jeunesse, Femmes...) sont calculés automatiquement.',
        'Finances, cultes et équipe : Créez les comptes de vos collaborateurs dans « Équipe du Pasteur » et enregistrez vos cultes, dîmes et offrandes avec reçus officiels automatiques.',
      ],
      tips: [
        'Vous pouvez imprimer des fiches d’inscription vierges A4 comportant la mention de tranche d’âge et le visa administratif pour les accueils du dimanche.',
        'Toutes vos données fonctionnent en local hors-ligne et se synchronisent dès que la connexion revient.',
      ],
    },
    {
      id: 'collaborator-stamps',
      category: 'stamps',
      title: 'Signatures & Tampons Standard des Collaborateurs',
      badge: 'Mis à jour v2.7',
      updatedInVersion: '2.7.0',
      iconKey: 'stamp',
      summary: 'Chaque collaborateur dispose de sa propre signature et d’un tampon officiel portant le nom de l’église, sans jamais se confondre avec la signature du Pasteur.',
      steps: [
        'Ouvrez « Signature » dans la barre supérieure (ou depuis « Équipe du Pasteur ») pour enregistrer la signature manuscrite de chaque collaborateur (Trésorier, Secrétaire, Protocole, Gestionnaire des Biens, Communication).',
        'Si le collaborateur est déjà enregistré dans le registre des membres avec une signature sur sa fiche, GES-E-PRO la reprend automatiquement : aucune ressaisie n’est nécessaire.',
        'Un tampon numérique standard portant le nom officiel de votre église est généré automatiquement selon le rôle (ex : « TRÉSORERIE GÉNÉRALE » pour le Trésorier, « SECRÉTARIAT GÉNÉRAL » pour le Secrétariat, « GESTION DES BIENS » pour le patrimoine).',
        'Apposition automatique et ciblée : la signature et le tampon du Trésorier apparaissent sur les reçus de dîmes, attestations et bilans financiers ; le Secrétariat appose son visa administratif distinct de l’approbation du Pasteur ; les diplômes, cartes de baptême, dédicaces et actes pastoraux restent strictement réservés au Pasteur.',
      ],
      tips: [
        'Vous pouvez personnaliser la couleur d’encre, la forme (rond ou rectangulaire) ou importer un tampon scanné tout en conservant le nom de l’église.',
      ],
    },
    {
      id: 'members-demographics',
      category: 'members',
      title: 'Tranches d’Âge, Départements Automatiques, Cartes QR & Scan CNI',
      badge: 'Mis à jour v2.7',
      updatedInVersion: '2.7.0',
      iconKey: 'users',
      summary: 'Classement exact des effectifs par âge, affectation intelligente aux départements, dictée vocale et édition de cartes officielles.',
      steps: [
        'Classification automatique par tranche d’âge : dès qu’une date de naissance est renseignée, le membre est classé en Enfant (0-12 ans), Adolescent (13-17 ans), Jeune (18-35 ans), Adulte (36-59 ans) ou Personne âgée (60 ans et +).',
        'Effectifs & Fiche d’inscription : consultez les effectifs exacts de chaque catégorie dans « Démographie & Statistiques » et retrouvez la mention de tranche d’âge directement sur la fiche d’inscription imprimable A4.',
        'Affectation automatique aux départements : selon le sexe et l’âge, l’application affecte ou suggère automatiquement le département adapté (ex : ECODIM pour les enfants, Jeunesse pour les 13-35 ans, Département des Femmes pour les femmes adultes).',
        'WhatsApp Groupé & Groupes par Département : depuis Membres → « WhatsApp Groupé & Groupes » (ou Outils), envoyez des annonces ciblées à un département, aux membres actifs ou à toute l’église, créez vos groupes, intégrez des groupes WhatsApp déjà existants (chat.whatsapp.com) et exportez vos contacts (.vcf).',
        'Cartes de membres, Cartes de Baptême & Dictée vocale : créez des cartes Recto/Verso avec QR code, des cartes de baptême avec grille Sainte Cène, scannez les pièces d’identité (CNI/Passeport) et utilisez le micro pour remplir les champs par la voix.',
      ],
      tips: [
        'Utilisez la « Dictée Vocale Intelligente » en haut du formulaire membre pour remplir Nom, Prénom, Téléphone, Quartier et Profession d’une seule phrase.',
      ],
    },
    {
      id: 'cells-neighborhoods',
      category: 'cells',
      title: 'Quartiers d’Habitation & Création de Nouvelles Cellules',
      badge: 'Mis à jour v2.7',
      updatedInVersion: '2.7.0',
      iconKey: 'map',
      summary: 'Visualisez la répartition géographique des membres par quartier pour constituer ou multiplier vos cellules de maison.',
      steps: [
        'Renseignez le quartier d’habitation sur la fiche de chaque membre (dans le formulaire ou par dictée vocale).',
        'Ouvrez « Cellules de Maison » depuis l’onglet Outils : l’onglet « Quartiers & Noyaux » regroupe automatiquement tous vos membres par quartier.',
        'Repérez en un coup d’œil les zones où un noyau de fidèles est déjà formé mais sans cellule locale.',
        'Cliquez sur « + Créer une cellule dans ce quartier » : les habitants de ce quartier peuvent être rattachés en 1 clic et un responsable peut être choisi directement parmi eux.',
      ],
      tips: [
        'Si vous modifiez le nom ou le quartier d’une cellule existante, vous pouvez synchroniser automatiquement la fiche de tous les membres qui y sont rattachés.',
      ],
    },
    {
      id: 'treasury-assets',
      category: 'treasury',
      title: 'Trésorerie Certifiée, Reçus Officiels & Gestion des Biens',
      badge: 'Finances & Biens',
      iconKey: 'coins',
      summary: 'Transparence complète des dîmes, offrandes, dépenses et inventaire du patrimoine matériel de l’église.',
      steps: [
        'Saisir une dîme ou offrande : dans « Trésorerie », cliquez sur « + Nouvelle Contribution », choisissez le membre, le culte et le montant (FCFA, €, $...).',
        'Reçus et Attestations avec tampon Trésorerie : chaque reçu intègre automatiquement la signature et le tampon « TRÉSORERIE GÉNÉRALE » (ou du Pasteur selon le signataire configuré) et un QR code d’authenticité.',
        'Graphique de croissance financière : suivez clairement l’évolution mensuelle des recettes, dépenses et du solde net.',
        'Gestion des Biens : recensez les instruments, sonos, chaises, véhicules et terrains dans l’onglet « Biens », avec gestion des prêts et bons de sortie signés.',
      ],
      tips: [
        'Exportez chaque mois le grand livre ou le bilan périodique en PDF, Excel/CSV ou Word pour le conseil des anciens.',
      ],
    },
    {
      id: 'visits-alerts',
      category: 'visits',
      title: 'Scanner QR Présences, Alertes Absents & Visites Pastorales',
      badge: 'Pastorale & QR',
      iconKey: 'calendar',
      summary: 'Pointage rapide aux cultes, détection des membres absents, agenda de visites avec alarmes sonores et Boîte Pastorale.',
      steps: [
        'Scanner QR Code des cultes : scannez la carte de chaque fidèle à l’entrée du temple (rôle Protocole ou Pasteur) pour comptabiliser les présences en direct.',
        'Alertes Pasteur : l’application détecte automatiquement les membres actifs absents et propose un programme d’appels ou de visites d’encouragement.',
        'Agenda des visites & carillon d’alarme : planifiez vos visites aux malades, endeuillés et nouveaux convertis avec rappels sonores configurables.',
        'Boîte Pastorale & Intercession : centralisez les requêtes de prière confidentielles et le calendrier des heures de prière.',
      ],
      tips: [
        'Si la caméra ou le microphone est bloqué sur votre appareil, ouvrez Outils → « Autorisations Appareil » pour le guide de déblocage pas-à-pas.',
      ],
    },
    {
      id: 'storage-team',
      category: 'storage',
      title: 'Équipe du Pasteur, Multi-Églises, Exports & Dossier Stockage',
      badge: 'Sync & Sauvegarde',
      iconKey: 'folder',
      summary: 'Travaillez en équipe synchronisée en temps réel tout en gardant des sauvegardes complètes sur votre appareil.',
      steps: [
        'Équipe du Pasteur : créez des accès dédiés pour vos collaborateurs (Secrétaire, Trésorier, Protocole, Gestionnaire des Biens) avec mots de passe générés et synchronisés.',
        'Bouton Exporter Unifié : exportez vos listes et rapports en Word (.doc), PDF, Excel/CSV ou archive complète JSON.',
        'Dossier Stockage : retrouvez l’historique de tous vos fichiers exportés directement dans l’application pour les retélécharger à tout moment.',
        'Multi-Églises : gérez le siège principal et les annexes/missions régionales depuis une interface unifiée.',
      ],
      tips: [
        'Effectuez une sauvegarde complète JSON mensuelle sur une clé USB ou un support externe sécurisé.',
      ],
    },
    {
      id: 'updates-licenses',
      category: 'security',
      title: 'Mises à Jour de l’Application, Déblocage & Licences',
      badge: 'Mis à jour v2.7.1',
      updatedInVersion: '2.7.1',
      iconKey: 'shield',
      summary: 'Gardez l’application à jour sur tous vos appareils, débloquez une ancienne version installée sans perte de données et pilotez toutes les licences et appareils à distance.',
      steps: [
        'Mise à jour normale : lorsqu’une nouvelle version est disponible, cliquez sur « Mettre à jour maintenant » ou dans Outils → « Mises à Jour & Nouveautés ». Le cache est nettoyé intelligemment sans jamais effacer vos données.',
        'Déblocage d’une ancienne version déjà installée qui ne réagit plus : ouvrez l’adresse /api/app/update-repair directement dans le navigateur de cet appareil (ou partagez-la via WhatsApp). Elle supprime l’ancien cache bloqué sans toucher à vos données locales.',
        'Contrôle global des appareils & gestion à distance (Espace Concepteur) : visualisez chaque téléphone, tablette ou ordinateur sur lequel GES-E-PRO est installé (statut en ligne en direct, mode PWA/Web, église) et appliquez à distance une licence Perpétuelle, une prolongation d’Essai, une suspension ou une suppression.',
        ...(isDeveloperAppOrigin()
          ? [
              'Clé Maître & Code Concepteur par défaut : modifiables, régénérables ou réinitialisables exclusivement par le concepteur depuis l’onglet sécurisé « Clé Maître & Code » de l’Espace Concepteur.',
            ]
          : []),
        'Édition complète des clés d’activation : créez, modifiez (clé, bénéficiaire, nombre maximal d’appareils, date d’expiration, statut de paiement), suspendez ou supprimez n’importe quelle clé et compte.',
      ],
      tips: [
        'Si l’icône installée sur Android ou iPhone reste figée sur un ancien écran malgré le nettoyage, exportez une sauvegarde JSON puis supprimez uniquement l’icône de l’écran d’accueil et réinstallez-la depuis Chrome ou Safari.',
      ],
    },
    {
      id: 'faq',
      category: 'faq',
      title: 'Codes d’Accès par Défaut & Questions Fréquentes',
      badge: 'FAQ',
      iconKey: 'help',
      summary: 'Réponses rapides sur les mots de passe, le fonctionnement hors-ligne et l’installation mobile.',
      qa: [
        {
          q: 'Quels sont les codes d’accès par défaut des profils ?',
          a: 'Pasteur : 1234 • Pasteur Fondateur : 0000 • Pasteur Région : 1111 • Pasteur Église Annexe : 1122 • Missionnaire : 7890 • Secrétariat : 2345 • Trésorier : 3456 • Protocole : 4567 • Communication : 5678 • Gestionnaire des Biens : 6789.',
        },
        {
          q: 'Comment modifier mon mot de passe personnel ?',
          a: 'Depuis l’écran de verrouillage ou le sélecteur de profil, cliquez sur « Modifier le mot de passe », entrez l’ancien code puis validez votre nouveau code.',
        },
        {
          q: 'L’application fonctionne-t-elle sans connexion Internet ?',
          a: 'Oui, à 100 % ! Toutes les saisies, reçus, cartes QR, tampons, signatures et calculs fonctionnent localement sur votre appareil et se synchronisent dès le retour du réseau.',
        },
        {
          q: 'Comment installer GES-E-PRO sur Android, iPhone ou ordinateur ?',
          a: 'Dans Outils → « Installer l’Application », cliquez sur Installer (Android / Chrome / Edge) ou utilisez Partager → « Sur l’écran d’accueil » dans Safari sur iPhone/iPad.',
        },
      ],
    },
  ];
};

export const getOfficialPresentationSlides = (updateState?: AppUpdateState): PresentationSlideData[] => {
  const liveVersion = getLiveDocumentationVersion(updateState);
  return [
    {
      id: 'vision',
      badge: `1. Vision & Architecture • v${liveVersion}`,
      title: `GES-E-PRO v${liveVersion} : L'Excellence Pastorale & Ecclésiale`,
      subtitle: 'Solution complète, fluide et 100% opérationnelle hors-ligne et en réseau pour églises locales et missions.',
      summary:
        'Conçu pour les pasteurs, secrétariats, trésoriers et responsables de départements, GES-E-PRO centralise toute la vie spirituelle, administrative et financière de l’église avec une autonomie totale sur ordinateur, tablette et smartphone.',
      highlights: [
        {
          title: '100% Hors-Ligne & Synchronisation Cloud',
          desc: 'Vos cultes, reçus et pointages fonctionnent sans coupure même sans Internet, puis se synchronisent automatiquement.',
        },
        {
          title: 'Sécurité Multi-Rôles Stricte (RBAC)',
          desc: 'Accès cloisonnés : Pasteur Fondateur, Pasteur Région, Pasteur Local, Trésorier, Secrétaire, Protocole, Gestionnaire des Biens.',
        },
        {
          title: 'Mises à Jour Fiabilisées Multi-Appareils',
          desc: 'Actualisation propre du cache en 1 clic sur Android, iPhone, Windows et Mac sans jamais perdre les données locales.',
        },
        {
          title: 'Multi-Églises & Extensions Régionales',
          desc: 'Supervisez le siège central et toutes vos annexes ou églises de maison depuis une interface unifiée.',
        },
      ],
      quote: '« Mais que tout se fasse avec bienséance et avec ordre. » — 1 Corinthiens 14:40',
      speakerNotes: 'Présenter la vision globale de GES-E-PRO, sa robustesse hors-ligne et sa mise à jour continue.',
    },
    {
      id: 'church_team',
      badge: '2. Équipe, Signatures & Tampons',
      updatedInVersion: '2.7.0',
      title: 'Équipe Synchronisée, Signatures & Tampons Numériques Standard',
      subtitle: 'Signatures réutilisées automatiquement, tampons portant le nom de l’église et séparation stricte Pasteur / Collaborateurs.',
      summary:
        'Chaque collaborateur enregistre sa signature une seule fois (ou réutilise automatiquement celle de sa fiche membre) et reçoit un tampon officiel standard mentionnant sa fonction et le nom de l’église.',
      highlights: [
        {
          title: 'Tampons Standard avec Nom de l’Église',
          desc: 'Génération automatique : « TRÉSORERIE GÉNÉRALE », « SECRÉTARIAT GÉNÉRAL », « GESTION DES BIENS », « SERVICE PROTOCOLE ».',
        },
        {
          title: 'Réutilisation Automatique de Signature Membre',
          desc: 'Si le collaborateur est déjà enregistré comme membre avec sa signature, celle-ci est reprise automatiquement.',
        },
        {
          title: 'Zéro Confusion Pasteur vs Collaborateurs',
          desc: 'Les diplômes, baptêmes et actes pastoraux restent réservés au Pasteur ; reçus et visas portent le cachet du collaborateur compétent.',
        },
        {
          title: 'Connexion & Réception en Direct',
          desc: 'Le Pasteur génère les accès de son équipe et reçoit en temps réel les dîmes, inscriptions et présences saisies.',
        },
      ],
      quote: '« Deux valent mieux qu\'un, parce qu\'ils tirent un bon salaire de leur travail. » — Ecclésiaste 4:9',
      speakerNotes: 'Insister sur l’authenticité des tampons par rôle et l’absence de confusion avec la signature du Pasteur.',
    },
    {
      id: 'members',
      badge: '3. Registre & Cartes QR',
      title: 'Gestion des Membres, Cartes QR & Pièces d’Identité',
      subtitle: 'Recensement intelligent par la voix, scan CNI/Passeport, cartes Recto/Verso et fiches A4 prêtes à signer.',
      summary:
        'Enregistrez fidèles, nouveaux convertis et membres venus d’autres églises avec génération instantanée de matricules, cartes officielles scannables par QR code et archivage sécurisé des pièces d’identité.',
      highlights: [
        {
          title: 'Cartes de Membres & Cartes de Baptême QR',
          desc: 'Conception Recto/Verso haute qualité avec 6 thèmes de prestige, QR Code de pointage et impression A4.',
        },
        {
          title: 'Grille de Sainte Cène Personnalisable',
          desc: 'Cartes de baptême intégrant un registre d’émargement Sainte Cène (6, 12 ou 24 mois) avec cases de signatures.',
        },
        {
          title: 'Scan de Pièce d’Identité (CNI / Passeport)',
          desc: 'Importation recto/verso optimisée avec zoom haute définition directement attachée au dossier du fidèle.',
        },
        {
          title: 'Dictée Vocale Intelligente (Microphone)',
          desc: 'Dictez nom, téléphone, quartier, date de naissance et profession au micro pour remplir la fiche instantanément.',
        },
      ],
      quote: '« Connais bien l\'état de tes brebis, donne tes soins à tes troupeaux. » — Proverbes 27:23',
      speakerNotes: 'Démontrer la rapidité de l’enregistrement vocal et l’élégance des cartes officielles avec QR Code.',
    },
    {
      id: 'demographics',
      badge: '4. Âges, Départements & Quartiers',
      updatedInVersion: '2.7.0',
      title: 'Tranches d’Âge, Affectation Départements & Noyaux de Quartier',
      subtitle: 'Effectifs exacts par âge, orientation automatique selon le sexe et l’âge, et déploiement des cellules par quartier.',
      summary:
        'GES-E-PRO classe automatiquement chaque membre dans sa tranche d’âge, inscrit la mention officielle sur sa fiche A4, l’oriente vers le département approprié et regroupe les fidèles par quartier d’habitation.',
      highlights: [
        {
          title: '5 Tranches d’Âge & Effectifs Exacts',
          desc: 'Enfants (0-12 ans), Adolescents (13-17 ans), Jeunes (18-35 ans), Adultes (36-59 ans) et Personnes âgées (60 ans et +).',
        },
        {
          title: 'Mention sur la Fiche d’Inscription A4',
          desc: 'La catégorie d’âge (ex : Jeune, Adolescent, Enfant) apparaît automatiquement sur chaque fiche d’adhésion imprimée.',
        },
        {
          title: 'Affectation Auto selon Sexe & Âge',
          desc: 'Orientation automatique vers ECODIM, Jeunesse ou Département des Femmes (pour les femmes adultes) lors de l’inscription.',
        },
        {
          title: 'Carte des Quartiers & Nouvelles Cellules',
          desc: 'Visualisez les noyaux de membres par quartier d’habitation pour répartir les fidèles et créer de nouvelles cellules.',
        },
        {
          title: 'WhatsApp Groupes & Diffusion Ciblée',
          desc: 'Envoi groupé par département, membres actifs ou assemblée, création et intégration des groupes WhatsApp existants.',
        },
      ],
      quote: '« Et le Seigneur ajoutait chaque jour à l\'Église ceux qui étaient sauvés. » — Actes 2:47',
      speakerNotes: 'Mettre en avant la précision statistique par âge/sexe et l’aide stratégique à l’implantation de cellules.',
    },
    {
      id: 'treasury',
      badge: '5. Trésorerie & Patrimoine',
      title: 'Trésorerie Certifiée, Reçus Signés & Biens de l’Église',
      subtitle: 'Comptabilité transparente des dîmes/offrandes, graphique financier mensuel et gestion du patrimoine matériel.',
      summary:
        'Suivez chaque entrée et dépense en multi-devises avec reçus automatiques signés par la Trésorerie Générale, graphique de croissance lisible et registre complet des équipements et prêts de l’église.',
      highlights: [
        {
          title: 'Reçus Certifiés & Cachet Trésorerie Générale',
          desc: 'Émission en 1 clic de reçus de dîmes et attestations annuelles avec tampon officiel et signature du Trésorier.',
        },
        {
          title: 'Graphique de Croissance Financière',
          desc: 'Comparaison visuelle des recettes, dépenses et solde net mensuel en grands caractères immédiatement lisibles.',
        },
        {
          title: 'Patrimoine & Gestion des Biens',
          desc: 'Inventaire complet des matériels, suivi d’état et bons de sortie/prêt signés par le Gestionnaire des Biens.',
        },
        {
          title: 'Multi-Devises & Audits Exportables',
          desc: 'Prise en charge FCFA (XOF/XAF), Euro (€), Dollar ($), GNF avec exports comptables Excel, Word et PDF.',
        },
      ],
      quote: '« Apportez à la maison du trésor toutes les dîmes... » — Malachie 3:10',
      speakerNotes: 'Présenter les reçus automatiquement tamponnés par la Trésorerie Générale et la gestion des biens.',
    },
    {
      id: 'visits',
      badge: '6. Scanner QR, Alertes & Visites',
      title: 'Pointage QR, Alertes Absents & Agenda Pastoral',
      subtitle: 'Contrôle des présences aux cultes, suivi automatique des absents, visites planifiées et carillon d’alerte.',
      summary:
        'Ne perdez aucune brebis de vue : le pointage QR identifie les membres présents aux cultes, déclenche des alertes au Pasteur en cas d’absence prolongée et organise les visites à domicile.',
      highlights: [
        {
          title: 'Scanner QR Code aux Cultes',
          desc: 'Pointage rapide des présences par caméra avec calcul instantané des statistiques hommes, femmes et enfants.',
        },
        {
          title: 'Alertes Pasteur sur les Absents',
          desc: 'Détection automatique des fidèles absents et proposition de programme d’appels ou de visites urgentes.',
        },
        {
          title: 'Carillon Sonore & Rappels de Visites',
          desc: 'Alarmes visuelles et sonores configurables avant chaque visite aux malades, endeuillés ou nouveaux convertis.',
        },
        {
          title: 'Cure d’Âme & Secret Pastoral',
          desc: 'Dossiers d’accompagnement spirituel protégés et accessibles uniquement à la direction pastorale.',
        },
      ],
      quote: '« J\'étais malade, et vous m\'avez visité... » — Matthieu 25:36',
      speakerNotes: 'Souligner le lien direct entre le pointage QR et les alertes pastorales de visite aux absents.',
    },
    {
      id: 'prayers_cells',
      badge: '7. Prière & Cellules de Maison',
      title: 'Heures de Prière, Intercession & Réseau de Cellules',
      subtitle: 'Chaînes de prière avec alarme, Boîte Pastorale et coordination des cellules de quartier.',
      summary:
        'Structurez l’intercession quotidienne et rapprochez les croyants grâce à la gestion des cellules de quartier, animateurs et sujets de prière partagés.',
      highlights: [
        {
          title: 'Alarmes des Heures d’Intercession',
          desc: 'Rappels automatiques pour les veilles, réveils matinaux et programmes de jeûne et prière.',
        },
        {
          title: 'Boîte Pastorale Centralisée',
          desc: 'Espace unifié regroupant visites, cure d’âme, requêtes urgentes et cartes missionnaires officielles.',
        },
        {
          title: 'Cellules de Quartier Structurées',
          desc: 'Suivi des lieux de réunion, responsables désignés et effectifs exacts par quartier d’habitation.',
        },
        {
          title: 'Expansion Missionnaire Ciblée',
          desc: 'Identifiez les quartiers en forte croissance pour ouvrir de nouvelles cellules de proximité en 1 clic.',
        },
      ],
      quote: '« Priez sans cesse. Rendez grâces en toutes choses... » — 1 Thessaloniciens 5:17-18',
      speakerNotes: 'Montrer la synergie entre prière organisée et multiplication des cellules de maison.',
    },
    {
      id: 'trainings',
      badge: '8. Formation & Diplômes',
      title: 'Écoles Bibliques, Discipulat & Diplômes Certifiés',
      subtitle: 'Cursus d’affermissement, suivi des notes/présences et délivrance de diplômes signés par le Pasteur.',
      summary:
        'Accompagnez la maturation spirituelle de l’assemblée de la classe de baptême jusqu’à l’école des ouvriers avec relevés de notes et diplômes officiels vérifiables par QR Code.',
      highlights: [
        {
          title: 'Cursus Bibliques & Supports Intégrés',
          desc: 'Lecteur de cours intégré pour baptême, affermissement, discipulat et formation des responsables.',
        },
        {
          title: 'Diplômes & Relevés Certifiés QR',
          desc: 'Parchemins officiels comportant exclusivement le cachet et la signature du Pasteur avec QR de vérification.',
        },
        {
          title: 'Pointage & Évaluation des Élèves',
          desc: 'Suivi rigoureux des séances, calcul automatique des moyennes et attribution des mentions.',
        },
        {
          title: 'Archives des Promotions',
          desc: 'Historique complet des diplômés prêt pour l’intégration dans les ministères de l’église.',
        },
      ],
      quote: '« Ce que tu as entendu de moi... confie-le à des hommes fidèles... » — 2 Timothée 2:2',
      speakerNotes: 'Rappeler que les diplômes portent exclusivement le sceau pastoral officiel.',
    },
    {
      id: 'storage_exports',
      badge: '9. Exports, Aide & Mises à Jour',
      updatedInVersion: '2.7.0',
      title: 'Exports Universels, Mises à Jour Fiables & Aide Synchronisée',
      subtitle: 'Documents Word, PDF, Excel, archives JSON, stockage local et documentation automatiquement à jour.',
      summary:
        'Vos données restent souveraines et exploitables partout. De plus, l’application se met à jour proprement sur chaque appareil et maintient son Centre d’Aide et sa Présentation constamment synchronisés.',
      highlights: [
        {
          title: 'Bouton Exporter Unifié Multi-Formats',
          desc: 'Word (.doc) éditable, PDF officiel A4, Excel/CSV comptable ou sauvegarde JSON complète.',
        },
        {
          title: 'Dossier de Stockage Intégré',
          desc: 'Retrouvez et retéléchargez instantanément tous vos fichiers et plaquettes générés.',
        },
        {
          title: 'Mises à Jour Sans Blocage sur Tout Appareil',
          desc: 'Nettoyage intelligent du cache Service Worker avec préservation garantie de toutes les données enregistrées.',
        },
        {
          title: 'Aide & Présentation Auto-Actualisées',
          desc: 'À chaque modification de version, la documentation et la présentation se mettent automatiquement à jour.',
        },
      ],
      quote: '« Écris la vision, et grave-la sur des tables, afin qu\'on la lise couramment. » — Habacuc 2:2',
      speakerNotes: 'Rassurer sur la pérennité des archives et la fiabilité des mises à jour.',
    },
    {
      id: 'licensing',
      badge: '10. Appareils, Licences & Contrôle',
      updatedInVersion: '2.7.1',
      title: 'Parc d’Appareils, Licence Éthique & Gestion à Distance',
      subtitle: 'Essai gratuit 90 jours, licence perpétuelle 35 €, vue globale des appareils installés et contrôle complet à distance.',
      summary:
        'Accessible sur Android, iPhone, Windows et Mac, GES-E-PRO offre 3 mois d’essai gratuit puis une licence définitive à 35 € sans abonnement, avec une console Concepteur sécurisée pour superviser chaque appareil et gérer toutes les licences à distance.',
      highlights: [
        {
          title: 'Vue Globale de Tous les Appareils Installés',
          desc: 'Suivez en temps réel chaque appareil (OS, mode PWA/Web, version, église, statut en ligne) ayant installé ou ouvert GES-E-PRO.',
        },
        {
          title: 'Contrôle des Licences à Distance en Temps Réel',
          desc: 'Attribuez une licence à vie, prolongez un essai (+15j, +30j), suspendez ou réactivez n’importe quel appareil instantanément.',
        },
        {
          title: 'Édition Complète des Clés, Quotas & Expirations',
          desc: 'Modifiez librement les clés d’activation, le nombre maximal d’appareils autorisés, la date d’expiration et les bénéficiaires.',
        },
        {
          title: 'Assistance Directe : Prince Abel',
          desc: 'Support personnalisé et émission de clés au +225 07 47 15 82 45 / NPRINCEABEL@gmail.com.',
        },
      ],
      quote: '« Vous avez reçu gratuitement, donnez gratuitement. » — Matthieu 10:8',
      speakerNotes: 'Conclure sur la souplesse de la licence 35 € et le contrôle total des appareils et licences à distance.',
    },
  ];
};

export const getVideoPresentationChapters = (updateState?: AppUpdateState): VideoChapterDefinition[] => {
  const liveVersion = getLiveDocumentationVersion(updateState);
  return [
    {
      id: 'chap-intro',
      number: 1,
      title: `Vision Pastorale & GES-E-PRO v${liveVersion}`,
      subtitle: 'Conçu par Prince Abel pour l’excellence, l’ordre ecclésial et la fiabilité multi-appareils',
      duration: 30,
      iconKey: 'church',
      color: 'amber',
      badge: `Vision • v${liveVersion}`,
      narration: `Bienvenue dans la présentation officielle de GES-E-PRO version ${liveVersion}, la plateforme d'excellence pour la gestion pastorale et administrative de votre église locale ou mission, conçue par Prince Abel. Fonctionnant à 100% hors-ligne avec synchronisation cloud, elle se met à jour sans blocage sur tous vos appareils.`,
      subtitles: [
        `Bienvenue dans la présentation officielle de GES-E-PRO v${liveVersion}.`,
        'Solution d’excellence pastorale conçue par Prince Abel.',
        '100% fonctionnel hors-ligne avec synchronisation temps réel.',
        'Mises à jour fiables sur Android, iPhone, Windows et Mac.',
      ],
    },
    {
      id: 'chap-members',
      number: 2,
      title: 'Fidèles, Tranches d’Âge, Départements & Quartiers',
      subtitle: 'Dictée vocale, classement automatique par âge/sexe, cartes QR et cellules de quartier',
      duration: 30,
      iconKey: 'users',
      color: 'blue',
      badge: 'Membres & Démographie',
      narration:
        'Enregistrez vos fidèles par la voix et générez leurs cartes QR et fiches A4. GES-E-PRO classe automatiquement chaque membre par tranche d’âge, l’affecte au département adapté selon son sexe et son âge comme la Jeunesse ou les Femmes, et regroupe les membres par quartier pour créer de nouvelles cellules.',
      subtitles: [
        'Classement auto : Enfant, Ado, Jeune, Adulte et Personne âgée.',
        'Affectation automatique aux départements (Jeunesse, Femmes, ECODIM).',
        'Carte des quartiers d’habitation pour créer de nouvelles cellules.',
        'Cartes de membres, cartes de baptême Sainte Cène & scan CNI.',
      ],
    },
    {
      id: 'chap-treasury',
      number: 3,
      title: 'Trésorerie, Tampons Collaborateurs & Biens',
      subtitle: 'Signatures enregistrées une fois, tampons standard avec nom d’église et patrimoine',
      duration: 30,
      iconKey: 'coins',
      color: 'emerald',
      badge: 'Finances & Tampons',
      narration:
        'Chaque collaborateur dispose de sa signature et d’un tampon standard comportant le nom de l’église, comme Trésorerie Générale ou Secrétariat Général, sans aucune confusion avec les documents du Pasteur. Gérez les dîmes, reçus certifiés, graphiques financiers et biens matériels.',
      subtitles: [
        'Tampons officiels avec le nom de l’église par rôle collaborateur.',
        'Signature membre réutilisée automatiquement si déjà enregistrée.',
        'Reçus certifiés, graphique financier et bilan des dîmes.',
        'Inventaire du patrimoine, équipements et bons de prêt signés.',
      ],
    },
    {
      id: 'chap-visits',
      number: 4,
      title: 'Scanner QR, Alertes Absents & Visites Pastorales',
      subtitle: 'Pointage des cultes, alarme sonore de visites, prière et secret pastoral',
      duration: 30,
      iconKey: 'calendar',
      color: 'rose',
      badge: 'Pastorale & QR',
      narration:
        'Pointez les présences aux cultes par QR code et recevez automatiquement les alertes pastorales sur les fidèles absents. Planifiez les visites avec carillon d’alarme et protégez la cure d’âme dans la Boîte Pastorale confidentielle.',
      subtitles: [
        'Scanner QR Code rapide aux cultes et réunions.',
        'Alertes automatiques au Pasteur pour appeler ou visiter les absents.',
        'Agenda des visites avec carillon d’alerte sonore.',
        'Boîte Pastorale & heures d’intercession quotidiennes.',
      ],
    },
    {
      id: 'chap-storage',
      number: 5,
      title: 'Équipe du Pasteur, Exports & Sauvegardes Locales',
      subtitle: 'Connexion unique de l’église, Word/PDF/Excel/JSON et multi-annexes',
      duration: 30,
      iconKey: 'shield',
      color: 'indigo',
      badge: 'Équipe & Stockage',
      narration:
        'Connectez toute votre équipe sous l’identité de l’église avec des mots de passe générés par le Pasteur. Exportez vos rapports en Word, PDF, Excel ou archive JSON complète et supervisez le siège central comme toutes vos annexes.',
      subtitles: [
        'Codes collaborateurs générés par le Pasteur & sync temps réel.',
        'Exports universels Word (.doc), PDF, Excel/CSV et JSON.',
        'Dossier de stockage intégré pour retrouver vos fichiers.',
        'Supervision multi-églises : siège central et extensions.',
      ],
    },
    {
      id: 'chap-license',
      number: 6,
      title: 'Parc d’Appareils, Licences & Gestion à Distance',
      subtitle: 'Vue de tous les appareils installés, édition complète des clés et contrôle à distance en temps réel',
      duration: 30,
      iconKey: 'crown',
      color: 'amber',
      badge: 'Appareils & Licences',
      narration:
        'Profitez de 90 jours d’essai gratuit complet, puis d’une licence perpétuelle unique à 35 euros. L’Espace Concepteur sécurisé permet de voir tous les appareils sur lesquels l’application est installée, modifier ou supprimer les clés, et piloter chaque licence à distance en temps réel.',
      subtitles: [
        '90 jours d’essai gratuit complet puis licence unique 35 €.',
        'Vue complète de tous les appareils installés et de leur statut en ligne.',
        'Gestion des licences à distance : perpétuelle, prolongation, suspension.',
        'Édition totale des clés, limites d’appareils, expirations et suppressions.',
      ],
    },
  ];
};
