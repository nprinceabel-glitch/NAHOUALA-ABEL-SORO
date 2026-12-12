import { TrainingProgram } from '../types';

export const COURSE_LESSONS_DATA: Record<string, TrainingProgram['modules']> = {
  'prog-1': [
    {
      id: 'mod-1-1',
      title: 'Fondements bibliques de la délivrance et identité en Christ',
      durationHours: 6,
      description: 'Étude approfondie des Écritures sur la victoire définitive acquise à la Croix et notre position assise dans les lieux célestes en Christ.',
      order: 1,
      lessons: [
        {
          id: 'les-1-1-1',
          title: 'La Défaite légale et totale de Satan à Golgotha',
          durationMinutes: 45,
          keyVerse: 'Colossiens 2:15 - « Il a dépouillé les dominations et les autorités, et les a livrées publiquement en spectacle, en triomphant d\'elles par la croix. »',
          biblicalReferences: ['Colossiens 2:13-15', 'Luc 10:19', '1 Jean 3:8', 'Hébreux 2:14-15'],
          mainPoints: [
            'L\'œuvre expiatoire de Christ a réglé définitivement la question de notre culpabilité et brisé le droit de juridiction de l\'ennemi.',
            'Différence doctrinale essentielle entre possession démoniaque (impossible pour un esprit régénéré habité par le Saint-Esprit) et oppression/tourment de l\'âme et du corps.',
            'La puissance du Sang de l\'Agneau comme bouclier et plaidoyer suprême pour le croyant.'
          ],
          practicalApplication: 'Ne plus jamais craindre les menaces nocturnes, sorcellerie ou incantations, mais proclamer quotidiennement avec autorité sa délivrance en Jésus-Christ.',
          prayerFocus: 'Prière de proclamation solennelle de la Seigneurie de Jésus et de sanctification par Son précieux sang.',
          studyQuestions: [
            'Quels sont les trois droits légaux que le diable a perdus à la Croix selon Colossiens 2 ?',
            'Comment expliquer qu\'un chrétien puisse encore souffrir d\'oppressions spirituelles ?'
          ]
        },
        {
          id: 'les-1-1-2',
          title: 'Notre Position Céleste et l\'Autorité Conférée au Disciple',
          durationMinutes: 50,
          keyVerse: 'Éphésiens 2:6 - « Il nous a ressuscités ensemble, et nous a fait asseoir ensemble dans les lieux célestes, en Jésus-Christ. »',
          biblicalReferences: ['Éphésiens 1:19-23', 'Éphésiens 2:4-7', 'Marc 16:17-18'],
          mainPoints: [
            'Le croyant ne combat pas POUR la victoire, il combat DEPUIS la victoire déjà acquise par Jésus-Christ.',
            'L\'autorité spirituelle découle directement de la soumission à Dieu (Jacques 4:7).',
            'Le mandat de chasser les démons donné à tout disciple qui croit (Marc 16:17).'
          ],
          practicalApplication: 'Chaque matin, prendre 5 minutes pour déclarer verbalement son statut d\'ambassadeur du Royaume de Dieu et refuser toute pensée d\'infériorité.',
          prayerFocus: 'Prière pour le discernement spirituel et le revêtement de puissance pour agir au Nom de Jésus.',
          studyQuestions: [
            'Quelle est la différence fondamentale entre la puissance (dunamis) et l\'autorité (exousia) spirituelle ?',
            'Pourquoi la soumission spirituelle est-elle la clé de voûte de l\'autorité ?'
          ]
        }
      ]
    },
    {
      id: 'mod-1-2',
      title: 'Diagnostic des portes d\'accès et racines d\'iniquité',
      durationHours: 6,
      description: 'Identifier avec précision les malédictions familiales, pactes occultes involontaires, autels ancestraux et blessures profondes de l\'âme.',
      order: 2,
      lessons: [
        {
          id: 'les-1-2-1',
          title: 'Comprendre les Autels Familiaux et les Alliances Ancestrales',
          durationMinutes: 55,
          keyVerse: 'Galates 3:13 - « Christ nous a rachetés de la malédiction de la loi, étant devenu malédiction pour nous; car il est écrit: Maudit est quiconque est pendu au bois. »',
          biblicalReferences: ['Exode 20:4-6', 'Juges 6:25-27', 'Néhémie 1:5-11', 'Lévitique 26:40-42'],
          mainPoints: [
            'Un autel spirituel est un lieu de transaction entre le monde invisible et le monde visible, soutenu par des sacrifices et des paroles.',
            'Comment les pratiques idolâtres des ancêtres (fétiches, sacrifices rituels, bois sacrés, eaux) établissent des réclamations sur la descendance.',
            'L\'exemple biblique de Gédéon : avant de délivrer Israël, il a dû renverser l\'autel de Baal bâti par son propre père.',
            'Le principe de la repentance identificatrice (Néhémie et Daniel confessant les péchés de leurs pères).'
          ],
          practicalApplication: 'Faire l\'inventaire spirituel des récurrences familiales (morts subites, divorces répétés, stérilité inexpliquée, échecs au seuil de la réussite) et les apporter à la Croix.',
          prayerFocus: 'Brisement des autels réclamateurs et annulation des réclamations sataniques par le Sang de Jésus.',
          studyQuestions: [
            'Quels signes concrets révèlent la présence d\'un autel familial actif dans une lignée ?',
            'Comment le Sang de Jésus parle-t-il plus favorablement que tout sacrifice sacrificiel ancestral (Hébreux 12:24) ?'
          ]
        },
        {
          id: 'les-1-2-2',
          title: 'Fermer les Portes de l\'Âme : Le Pardon et la Guérison Intérieure',
          durationMinutes: 45,
          keyVerse: 'Éphésiens 4:26-27 - « Si vous vous mettez en colère, ne péchez point; que le soleil ne se couche pas sur votre colère, et ne donnez pas accès au diable. »',
          biblicalReferences: ['Matthieu 18:21-35', 'Proverbes 4:23', '2 Corinthiens 2:10-11'],
          mainPoints: [
            'Le manque de pardon, l\'amertume et le ressentiment sont les portes d\'entrée n°1 utilisées par les esprits tourmenteurs.',
            'Pardonner n\'est pas un sentiment mais une décision de volonté basée sur l\'obéissance à Dieu.',
            'La guérison des traumatismes de l\'enfance et des paroles de malédiction proférées par des figures d\'autorité.'
          ],
          practicalApplication: 'Dresser une liste de toute personne envers qui subsiste une rancune et prononcer verbalement leur pardon en présence du Seigneur.',
          prayerFocus: 'Prière de libération de l\'amertume et restauration de l\'âme par la grâce divine.',
          studyQuestions: [
            'Selon la parabole du serviteur impitoyable (Matthieu 18), qui sont les "bourreaux" auxquels le serviteur est livré ?',
            'Comment distinguer le pardon chrétien de l\'oubli passif ?'
          ]
        }
      ]
    },
    {
      id: 'mod-1-3',
      title: 'L\'Autorité du Croyant et l\'utilisation du Nom de Jésus',
      durationHours: 8,
      description: 'Pratique concrète du combat spirituel, maniement des armes de Dieu et formulation de prières déclaratives ciblées et prophétiques.',
      order: 3,
      lessons: [
        {
          id: 'les-1-3-1',
          title: 'L\'Armure Complète de Dieu (Éphésiens 6)',
          durationMinutes: 60,
          keyVerse: 'Éphésiens 6:11 - « Revêtez-vous de toutes les armes de Dieu, afin de pouvoir tenir ferme contre les ruses du diable. »',
          biblicalReferences: ['Éphésiens 6:10-18', '2 Corinthiens 10:3-5', 'Romains 13:12-14'],
          mainPoints: [
            'La ceinture de la vérité : vivre dans la transparence et rejeter le mensonge.',
            'La cuirasse de la justice : s\'appuyer sur la justice de Christ et garder un cœur pur.',
            'Le bouclier de la foi : éteindre TOUS les traits enflammés du Malin (doutes, accusations, peurs).',
            'Le casque du salut et l\'épée de l\'Esprit qui est la Parole de Dieu (le "Rhema" proclamé).'
          ],
          practicalApplication: 'Chaque matin, faire la déclaration prophétique du port de l\'armure de Dieu avant d\'engager toute activité.',
          prayerFocus: 'Prière d\'activation des armes spirituelles et de renforcement de la foi.',
          studyQuestions: [
            'Quelle est la seule arme offensive mentionnée dans l\'armure d\'Éphésiens 6 ?',
            'Comment Jésus a-t-il utilisé l\'épée de l\'Esprit lors de la tentation au désert (Matthieu 4) ?'
          ]
        }
      ]
    },
    {
      id: 'mod-1-4',
      title: 'Conserver sa délivrance et marcher dans la sanctification',
      durationHours: 6,
      description: 'Stratégies pratiques pour fermer toute brèche, veiller sur ses pensées et demeurer en permanence sous la couverture du Saint-Esprit.',
      order: 4,
      lessons: [
        {
          id: 'les-1-4-1',
          title: 'Éviter le Piège de la Maison Vide (Matthieu 12)',
          durationMinutes: 45,
          keyVerse: 'Matthieu 12:44-45 - « Alors il dit: Je retournerai dans ma maison d\'où je suis sorti; et, quand il arrive, il la trouve vide, balayée et ornée... et le dernier état de cet homme devient pire que le premier. »',
          biblicalReferences: ['Matthieu 12:43-45', 'Jean 5:14', 'Galates 5:16-25'],
          mainPoints: [
            'Une délivrance sans sanctification ni communion chrétienne active est vouée à l\'échec.',
            'Remplir l\'espace libéré par la présence du Saint-Esprit, la méditation quotidienne de la Parole et la louange.',
            'La discipline des yeux, des oreilles et de la bouche (garder les portes des sens).'
          ],
          practicalApplication: 'Établir un autel familial régulier, s\'intégrer fidèlement dans une cellule de maison de la GES et servir dans un département.',
          prayerFocus: 'Prière de consécration totale au Saint-Esprit et scellage divin.',
          studyQuestions: [
            'Pourquoi le démon expulsé cherche-t-il à revenir avec sept autres esprits plus méchants ?',
            'Quels sont les 3 piliers indispensables pour maintenir une délivrance durable ?'
          ]
        }
      ]
    }
  ],
  'prog-2': [
    {
      id: 'mod-2-1',
      title: 'Le Salut par grâce et la Nouvelle Naissance',
      durationHours: 4,
      description: 'Comprendre l\'œuvre rédemptrice de la Croix, l\'assurance du salut éternel et notre nouvelle nature régénérée.',
      order: 1,
      lessons: [
        {
          id: 'les-2-1-1',
          title: 'Qu\'est-ce que Naître de Nouveau ?',
          durationMinutes: 40,
          keyVerse: '2 Corinthiens 5:17 - « Si quelqu\'un est en Christ, il est une nouvelle créature. Les choses anciennes sont passées; voici, toutes choses sont devenues nouvelles. »',
          biblicalReferences: ['Jean 3:1-8', '2 Corinthiens 5:17', 'Romains 8:14-17', 'Tite 3:5'],
          mainPoints: [
            'La religion réforme l\'extérieur, la régénération en Christ recrée l\'esprit intérieur de l\'homme.',
            'Le témoignage intérieur du Saint-Esprit qui atteste que nous sommes enfants de Dieu (Romains 8:16).',
            'La rupture spirituelle avec l\'héritage de malédiction d\'Adam.'
          ],
          practicalApplication: 'Apprendre par cœur 2 Corinthiens 5:17 et remercier Dieu pour le cadeau inestimable de la grâce.',
          prayerFocus: 'Action de grâce pour la vie éternelle et assurance inébranlable du salut.',
          studyQuestions: [
            'Quelle réponse Jésus a-t-il donnée à Nicodème qui s\'interrogeait sur la nouvelle naissance ?',
            'Peut-on perdre l\'assurance du salut par de simples doutes ou des attaques de l\'ennemi ?'
          ]
        }
      ]
    },
    {
      id: 'mod-2-2',
      title: 'La vie de prière et l\'intimité avec le Saint-Esprit',
      durationHours: 4,
      description: 'Développer une communion quotidienne avec Dieu à travers la prière méthodique, le jeûne sanctifié et la louange continue.',
      order: 2,
      lessons: [
        {
          id: 'les-2-2-1',
          title: 'Le Modèle du Notre Père et le Lieu Secret',
          durationMinutes: 45,
          keyVerse: 'Matthieu 6:6 - « Mais quand tu pries, entre dans ta chambre, ferme ta porte, et prie ton Père qui est là dans le lieu secret; et ton Père, qui voit dans le secret, te le rendra. »',
          biblicalReferences: ['Matthieu 6:5-13', '1 Thessaloniciens 5:17', 'Luc 18:1-8', 'Philippiens 4:6-7'],
          mainPoints: [
            'La prière n\'est pas un monologue religieux mais un dialogue d\'amour filial avec le Créateur.',
            'Les étapes du modèle du Notre Père : Adoration, Règne de Dieu, Requête quotidienne, Pardon reçu et accordé, Protection et Gloire éternelle.',
            'La puissance du jeûne biblique pour affaiblir la chair et aiguiser les sens spirituels.'
          ],
          practicalApplication: 'Fixer un créneau horaire précis et non négociable de 25 minutes chaque matin pour le face-à-face avec Dieu.',
          prayerFocus: 'Consécration du temps personnel et soif de la présence manifeste de Dieu.',
          studyQuestions: [
            'Quels sont les dangers de la prière pharisienne dénoncés par Jésus dans Matthieu 6 ?',
            'Comment surmonter les distractions et la paresse spirituelle dans la prière ?'
          ]
        }
      ]
    },
    {
      id: 'mod-2-3',
      title: 'Méditation quotidienne et mise en pratique de la Bible',
      durationHours: 4,
      description: 'Méthodes concrètes de lecture, mémorisation, méditation et obéissance pratique à la Parole vivante de Dieu.',
      order: 3,
      lessons: [
        {
          id: 'les-2-3-1',
          title: 'La Bible : Nourriture Spirituelle Indispensable',
          durationMinutes: 40,
          keyVerse: 'Josué 1:8 - « Que ce livre de la loi ne s\'éloigne point de ta bouche; médite-le jour et nuit, pour agir fidèlement selon tout ce qui y est écrit... »',
          biblicalReferences: ['Psaume 119:105', '2 Timothée 3:16-17', 'Hébreux 4:12', 'Jacques 1:22-25'],
          mainPoints: [
            'La différence entre la lecture intellectuelle et la méditation profonde (rumination spirituelle).',
            'La méthode SOAP (Scripture, Observation, Application, Prayer) pour le culte personnel.',
            'Être un faiseur de la Parole et non un simple auditeur oublieux.'
          ],
          practicalApplication: 'Tenir un journal spirituel personnel dans lequel noter chaque jour un verset et son application concrète pour la journée.',
          prayerFocus: 'Demander l\'illumination des yeux du cœur par le Saint-Esprit (Éphésiens 1:17-18).',
          studyQuestions: [
            'Pourquoi la Parole de Dieu est-elle comparée à une épée à double tranchant dans Hébreux 4 ?',
            'Quels sont les bénéfices promis à Josué s\'il méditait la Parole jour et nuit ?'
          ]
        }
      ]
    },
    {
      id: 'mod-2-4',
      title: 'La vie d\'église, la communion fraternelle et le témoignage',
      durationHours: 4,
      description: 'Le rôle de chaque membre dans le Corps de Christ, l\'importance de la redevabilité et le partage audacieux de sa foi.',
      order: 4,
      lessons: [
        {
          id: 'les-2-4-1',
          title: 'L\'Église Locale : Famille de Dieu et Colonne de la Vérité',
          durationMinutes: 45,
          keyVerse: 'Actes 2:42 - « Ils persévéraient dans l\'enseignement des apôtres, dans la communion fraternelle, dans la fraction du pain, et dans les prières. »',
          biblicalReferences: ['Actes 2:42-47', 'Hébreux 10:24-25', '1 Corinthiens 12:12-27', '1 Pierre 3:15'],
          mainPoints: [
            'Il n\'existe pas de chrétien isolé ou nomade dans le Nouveau Testament.',
            'Chaque croyant a reçu un don particulier pour l\'édification commune de l\'église.',
            'Comment témoigner simplement de Jésus en 3 minutes en racontant son histoire personnelle.'
          ],
          practicalApplication: 'S\'inscrire dans un département de service à la GES et inviter au moins une connaissance au culte ce mois-ci.',
          prayerFocus: 'Prière pour l\'unité du Corps de Christ et le fardeau des âmes perdues.',
          studyQuestions: [
            'Pourquoi l\'auteur aux Hébreux exhorte-t-il à ne pas abandonner notre assemblée ?',
            'Quels sont les 3 éléments clés d\'un témoignage percutant de conversion ?'
          ]
        }
      ]
    }
  ],
  'prog-3': [
    {
      id: 'mod-3-1',
      title: 'Signification spirituelle du baptême par immersion',
      durationHours: 4,
      description: 'Mourir avec Christ au vieil homme et ressusciter en nouveauté de vie selon Romains 6.',
      order: 1,
      lessons: [
        {
          id: 'les-3-1-1',
          title: 'L\'Immersion : Identification Publique à la Mort et Résurrection de Jésus',
          durationMinutes: 45,
          keyVerse: 'Romains 6:4 - « Nous avons donc été ensevelis avec lui par le baptême en sa mort, afin que, comme Christ est ressuscité des morts par la gloire du Père, de même nous aussi nous marchions en nouveauté de vie. »',
          biblicalReferences: ['Romains 6:3-11', 'Matthieu 28:19', 'Marc 16:16', 'Actes 8:36-39'],
          mainPoints: [
            'Le mot grec "baptizo" signifie littéralement immerger, plonger totalement sous l\'eau.',
            'La descente dans l\'eau symbolise l\'ensevelissement définitif de l\'ancienne vie de péché.',
            'La sortie de l\'eau marque le début officiel de la marche en nouveauté de vie avec Christ.'
          ],
          practicalApplication: 'Méditer sur le renoncement total aux coutumes païennes et préparer son cœur dans le jeûne avant le jour du baptême.',
          prayerFocus: 'Prière de brisement des derniers liens avec l\'ancienne nature et consécration totale.',
          studyQuestions: [
            'Pourquoi le baptême biblique requiert-il une foi personnelle et consciente avant d\'être immergé ?',
            'Que s\'est-il passé au ciel lors du baptême d\'eau de Jésus dans le Jourdain (Matthieu 3:16-17) ?'
          ]
        }
      ]
    },
    {
      id: 'mod-3-2',
      title: 'L\'Engagement d\'une bonne conscience devant Dieu',
      durationHours: 4,
      description: 'Renoncement public au monde, aux œuvres des ténèbres et confession solennelle de Jésus comme Seigneur et Sauveur.',
      order: 2,
      lessons: [
        {
          id: 'les-3-2-1',
          title: 'Le Pacte avec Dieu : L\'Alliance d\'une Bonne Conscience',
          durationMinutes: 40,
          keyVerse: '1 Pierre 3:21 - « Cette eau était une figure du baptême, qui n\'est pas la purification des souillures du corps, mais l\'engagement d\'une bonne conscience envers Dieu, et qui maintenant vous sauve, vous aussi, par la résurrection de Jésus-Christ. »',
          biblicalReferences: ['1 Pierre 3:21', 'Colossiens 2:11-12', 'Actes 2:38-41'],
          mainPoints: [
            'Le baptême est un témoignage public devant les anges, les hommes et les démons.',
            'L\'abandon des objets fétiches, talismans et compromis moraux.',
            'L\'accueil dans la pleine communion fraternelle et la participation à la Sainte Cène.'
          ],
          practicalApplication: 'Écrire sa profession de foi personnelle à proclamer lors de la cérémonie de baptême.',
          prayerFocus: 'Fidélité jusqu\'à la fin et marche sainte sans tache ni ride.',
          studyQuestions: [
            'Pourquoi 1 Pierre 3:21 définit-il le baptême comme l\'engagement d\'une bonne conscience envers Dieu ?',
            'Quelles responsabilités nouvelles accompagnent le baptême d\'eau dans l\'église locale ?'
          ]
        }
      ]
    }
  ]
};

export function enrichProgramWithLessons(program: TrainingProgram): TrainingProgram {
  const customModules = COURSE_LESSONS_DATA[program.id];
  if (!customModules) {
    // Generate default structured lessons if not explicitly in database
    const enrichedModules = program.modules.map((mod, idx) => {
      if (mod.lessons && mod.lessons.length > 0) return mod;
      return {
        ...mod,
        lessons: [
          {
            id: `${mod.id}-les-1`,
            title: `Cours Fondamental : ${mod.title}`,
            durationMinutes: 45,
            keyVerse: '2 Timothée 3:16-17 - « Toute Écriture est inspirée de Dieu, et utile pour enseigner, pour convaincre, pour corriger, pour instruire dans la justice... »',
            biblicalReferences: ['2 Timothée 3:16-17', 'Hébreux 4:12', 'Jean 8:31-32'],
            mainPoints: [
              mod.description || 'Étude systématique de la doctrine chrétienne et des ordonnances divines.',
              'Assimilation des principes spirituels selon la vision apostolique et prophétique de la GES.',
              'Mise en œuvre concrète dans le service chrétien et le témoignage quotidien.'
            ],
            practicalApplication: 'Méditer ce module dans la prière personnelle, prendre des notes d\'étude et appliquer les résolutions bibliques sans tarder.',
            prayerFocus: 'Prière pour la grâce d\'obéissance et la sagesse du Saint-Esprit.',
            studyQuestions: [
              `Quels sont les points clés à retenir de ce module ${idx + 1} ?`,
              'Comment cet enseignement transforme-t-il votre marche avec le Seigneur ?'
            ]
          }
        ]
      };
    });
    return { ...program, modules: enrichedModules };
  }

  // Merge custom modules lessons with program
  const mergedModules = program.modules.map((m) => {
    const found = customModules.find((cm) => cm.id === m.id || cm.order === m.order);
    return {
      ...m,
      lessons: found?.lessons || [
        {
          id: `${m.id}-def`,
          title: m.title,
          durationMinutes: 45,
          keyVerse: 'Josué 1:8 - « Que ce livre de la loi ne s\'éloigne point de ta bouche... »',
          biblicalReferences: ['Psaume 119:105'],
          mainPoints: [m.description],
          practicalApplication: 'Mettre en pratique dans sa vie quotidienne.',
          prayerFocus: 'Prière de consécration.'
        }
      ]
    };
  });

  return { ...program, modules: mergedModules };
}
