import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Send,
  MessageSquare,
  Phone,
  Copy,
  Check,
  Users,
  UserCheck,
  Link2,
  Plus,
  Edit3,
  Trash2,
  Download,
  ExternalLink,
  Search,
  RefreshCw,
  History,
  CheckSquare,
  Square,
  AlertCircle,
  Layers,
  Globe,
  UserPlus,
} from 'lucide-react';
import {
  ChurchConfig,
  Member,
  WhatsAppAudienceScope,
  WhatsAppBroadcastRecord,
  WhatsAppGroupRecord,
} from '../types';
import { StorageService } from '../services/storage';
import {
  buildWhatsAppDirectUrl,
  downloadVCardContacts,
  getAvailableDepartments,
  getEffectiveGroupMembers,
  getMembersForAudience,
  getWhatsAppScopeLabel,
  normalizeWhatsAppPhone,
  renderPersonalizedWhatsAppMessage,
  validateWhatsAppInviteUrl,
} from '../services/whatsappGroupService';

export type WhatsAppHubTab = 'broadcast' | 'groups' | 'individual';

interface WhatsAppMessagingModalProps {
  isOpen: boolean;
  onClose: () => void;
  member?: Member | null;
  allMembers?: Member[];
  config: ChurchConfig;
  initialTab?: WhatsAppHubTab;
  initialDepartment?: string;
  canManageGroups?: boolean;
  senderLabel?: string;
}

interface IndividualTemplate {
  id: string;
  title: string;
  category: string;
  buildText: (m: Member, c: ChurchConfig) => string;
}

interface BroadcastTemplate {
  id: string;
  title: string;
  category: string;
  buildText: (c: ChurchConfig, targetLabel: string, groupLink?: string) => string;
}

const INDIVIDUAL_TEMPLATES: IndividualTemplate[] = [
  {
    id: 'birthday',
    title: 'Anniversaire de Naissance',
    category: 'Vœux',
    buildText: (m, c) =>
      `Shalom bien-aimé(e) ${m.firstName} ! En ce jour béni où tu célèbres ton anniversaire de naissance, toute la communauté ${c.churchName} et la direction pastorale te souhaitent une merveilleuse fête. Que la grâce, la santé divine et la paix du Seigneur t'accompagnent selon 3 Jean 1:2 !`,
  },
  {
    id: 'communion_reminder',
    title: 'Rappel Sainte Cène',
    category: 'Cultes',
    buildText: (m, c) =>
      `Paix du Christ ${m.firstName} ! Nous te rappelons avec joie notre culte spécial de Sainte Cène ce dimanche à l'église ${c.churchName}. Veille à te munir de ta carte de baptême pour l'émargement. « Faites ceci en mémoire de moi » (1 Cor 11:24).`,
  },
  {
    id: 'baptism_anniversary',
    title: 'Anniversaire de Baptême',
    category: 'Vœux',
    buildText: (m, c) =>
      `Gloire à Dieu ${m.firstName} ! Aujourd'hui marque l'anniversaire de ton engagement solennel avec le Seigneur Jésus-Christ par les eaux du baptême à ${c.churchName}. Demeure inébranlable dans la foi (Colossiens 2:6-7).`,
  },
  {
    id: 'card_ready',
    title: 'Carte Officielle Prête',
    category: 'Secrétariat',
    buildText: (m, c) =>
      `Bonjour ${m.firstName} ! Le secrétariat de ${c.churchName} t'informe que ta carte officielle (Matricule : ${m.matricule}) a été imprimée et est disponible dès ce dimanche auprès du protocole.`,
  },
  {
    id: 'prayer_encouragement',
    title: 'Suivi Pastoral',
    category: 'Pastorale',
    buildText: (m) =>
      `Cher(e) ${m.firstName}, la direction pastorale pense à toi et continue d'intercéder pour toi et ta famille. « Ne crains rien, car je suis avec toi... » (Ésaïe 41:10). Si tu as un sujet urgent, réponds-nous simplement.`,
  },
  {
    id: 'welcome_visitor',
    title: 'Accueil Nouveau Venu',
    category: 'Intégration',
    buildText: (m, c) =>
      `Bienvenue à ${c.churchName}, cher(e) ${m.firstName} ! Nous avons été honorés de t'accueillir parmi nous. Tu es ici chez toi dans la maison de notre Père céleste. Que la paix de Dieu soit avec toi !`,
  },
];

const BROADCAST_TEMPLATES: BroadcastTemplate[] = [
  {
    id: 'dept_meeting',
    title: 'Convocation Réunion',
    category: 'Département',
    buildText: (c, targetLabel) =>
      `Shalom bien-aimé(e) {prenom} !\n\nVous êtes cordialement convié(e) à la réunion importante de *${targetLabel}* (${c.churchName}).\n📅 Date : [Indiquer la date]\n⏰ Heure : [Indiquer l'heure]\n📍 Lieu : [Temple / En ligne]\n\nVotre présence et votre ponctualité sont vivement souhaitées. Que Dieu vous bénisse !`,
  },
  {
    id: 'sunday_service',
    title: 'Annonce Culte / Programme',
    category: 'Assemblée',
    buildText: (c) =>
      `Paix et grâce {prenom} !\n\nToute la famille de *${c.churchName}* vous invite à notre grand culte de louange, d'adoration et d'édification.\n📅 Ce dimanche à [08h30]\n📍 ${c.address || 'Au Temple Principal'}\n\nVenez avec vos familles et invités recevoir votre bénédiction !`,
  },
  {
    id: 'group_invite',
    title: 'Invitation Groupe WhatsApp',
    category: 'Intégration',
    buildText: (c, targetLabel, groupLink) =>
      `Bonjour {prenom} !\n\nPour rester connecté(e) aux informations, sujets de prière et programmes de *${targetLabel}* (${c.churchName}), merci de rejoindre notre groupe WhatsApp officiel via le lien ci-dessous :\n👉 ${groupLink || '[Coller ici le lien chat.whatsapp.com/...]'}\n\nSoyez abondamment béni(e) !`,
  },
  {
    id: 'fast_prayer',
    title: 'Jeûne & Intercession',
    category: 'Prière',
    buildText: (c, targetLabel) =>
      `Shalom {prenom} (${targetLabel}) !\n\nNous entrons dans un temps spécial de jeûne et de prière à *${c.churchName}*.\n🙏 Sujet principal : [Réveil spirituel, familles & protection]\n⏰ Heure d'intercession : [18h00]\n\n« L'Éternel combattra pour vous » (Exode 14:14). Demeurons unis dans la prière !`,
  },
  {
    id: 'communion_batch',
    title: 'Rappel Sainte Cène',
    category: 'Sacrement',
    buildText: (c) =>
      `Paix du Christ {prenom} !\n\nCe dimanche nous célébrerons ensemble le culte de *Sainte Cène* à *${c.churchName}*. Préparons nos cœurs dans la prière et n'oublions pas nos cartes d'émargement.\nÀ dimanche dans la joie du Seigneur !`,
  },
  {
    id: 'mobilization',
    title: 'Mobilisation & Service',
    category: 'Activité',
    buildText: (c, targetLabel) =>
      `Chers membres de *${targetLabel}* (${c.churchName}),\n\nMerci à chacun pour votre engagement fidèle au service du Seigneur ! Un programme spécial de mobilisation et d'évangélisation se prépare. Répondez « PRÉSENT » pour confirmer votre disponibilité.\nEnsemble pour la gloire de Christ !`,
  },
];

export const WhatsAppMessagingModal: React.FC<WhatsAppMessagingModalProps> = ({
  isOpen,
  onClose,
  member: initialMember = null,
  allMembers = [],
  config,
  initialTab,
  initialDepartment,
  canManageGroups = true,
  senderLabel = 'Pasteur Principal',
}) => {
  const availableDepartments = useMemo(
    () => getAvailableDepartments(allMembers, config),
    [allMembers, config]
  );

  const defaultTab: WhatsAppHubTab =
    initialTab || (initialDepartment ? 'broadcast' : initialMember ? 'individual' : 'broadcast');

  const [activeTab, setActiveTab] = useState<WhatsAppHubTab>(defaultTab);
  const [groups, setGroups] = useState<WhatsAppGroupRecord[]>(() =>
    StorageService.getWhatsAppGroups()
  );
  const [broadcastHistory, setBroadcastHistory] = useState<WhatsAppBroadcastRecord[]>(() =>
    StorageService.getWhatsAppBroadcasts()
  );

  // Notification banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(t);
  }, [feedback]);

  // --- Individual Tab State ---
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    initialMember?.id || allMembers[0]?.id || ''
  );
  const currentMember = useMemo(
    () => allMembers.find((m) => m.id === selectedMemberId) || initialMember || allMembers[0] || null,
    [allMembers, selectedMemberId, initialMember]
  );
  const [selectedIndivTemplateId, setSelectedIndivTemplateId] = useState<string>('birthday');
  const [indivMessageBody, setIndivMessageBody] = useState<string>(() => {
    const target = initialMember || allMembers[0];
    return target ? INDIVIDUAL_TEMPLATES[0].buildText(target, config) : '';
  });
  const [copiedIndiv, setCopiedIndiv] = useState(false);

  // --- Broadcast Tab State ---
  const [broadcastTargetMode, setBroadcastTargetMode] = useState<
    'department' | 'active_members' | 'all_members' | 'saved_group'
  >(initialDepartment ? 'department' : 'department');
  const [broadcastDept, setBroadcastDept] = useState<string>(
    initialDepartment || availableDepartments[0] || 'Jeunesse (Impact)'
  );
  const [selectedBroadcastGroupId, setSelectedBroadcastGroupId] = useState<string>('');
  const [selectedBroadcastTemplateId, setSelectedBroadcastTemplateId] = useState<string>('dept_meeting');
  const [broadcastMessage, setBroadcastMessage] = useState<string>(() =>
    BROADCAST_TEMPLATES[0].buildText(
      config,
      initialDepartment || availableDepartments[0] || 'Jeunesse (Impact)'
    )
  );
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);
  const [copiedNumbers, setCopiedNumbers] = useState(false);
  const [recipientSearch, setRecipientSearch] = useState('');
  const [excludedInBatch, setExcludedInBatch] = useState<Record<string, boolean>>({});
  const [sentMemberIds, setSentMemberIds] = useState<Record<string, boolean>>({});
  const [showHistoryPanel, setShowHistoryPanel] = useState(false);

  // --- Groups Tab State ---
  const [groupFilter, setGroupFilter] = useState<'all' | 'department' | 'church_wide' | 'integrated'>('all');
  const [groupSearch, setGroupSearch] = useState('');
  const [isGroupFormOpen, setIsGroupFormOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);

  // Group Form Fields
  const [formIsExisting, setFormIsExisting] = useState(false);
  const [formScope, setFormScope] = useState<WhatsAppAudienceScope>('department');
  const [formDept, setFormDept] = useState<string>(availableDepartments[0] || 'Jeunesse (Impact)');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formInviteLink, setFormInviteLink] = useState('');
  const [formAdminName, setFormAdminName] = useState(config.leadPastor || '');
  const [formAdminPhone, setFormAdminPhone] = useState(config.phone || '');
  const [formAutoSync, setFormAutoSync] = useState(true);
  const [formCustomMemberIds, setFormCustomMemberIds] = useState<string[]>([]);
  const [formExcludedMemberIds, setFormExcludedMemberIds] = useState<string[]>([]);
  const [formMemberPickerSearch, setFormMemberPickerSearch] = useState('');

  // Sync on open / prop updates
  useEffect(() => {
    if (!isOpen) return;
    setGroups(StorageService.getWhatsAppGroups());
    setBroadcastHistory(StorageService.getWhatsAppBroadcasts());
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (initialDepartment) {
      setActiveTab('broadcast');
    } else if (initialMember) {
      setActiveTab('individual');
    } else {
      setActiveTab('broadcast');
    }

    if (initialDepartment) {
      setBroadcastTargetMode('department');
      setBroadcastDept(initialDepartment);
      const tpl = BROADCAST_TEMPLATES.find((t) => t.id === selectedBroadcastTemplateId) || BROADCAST_TEMPLATES[0];
      setBroadcastMessage(tpl.buildText(config, initialDepartment));
    }

    if (initialMember) {
      setSelectedMemberId(initialMember.id);
      const tpl = INDIVIDUAL_TEMPLATES.find((t) => t.id === selectedIndivTemplateId) || INDIVIDUAL_TEMPLATES[0];
      setIndivMessageBody(tpl.buildText(initialMember, config));
    }
  }, [isOpen, initialTab, initialDepartment, initialMember]);

  useEffect(() => {
    if (!isOpen) return;
    const onGroupsUpdated = () => {
      setGroups(StorageService.getWhatsAppGroups());
      setBroadcastHistory(StorageService.getWhatsAppBroadcasts());
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('ges-whatsapp-groups-updated', onGroupsUpdated);
    window.addEventListener('ges-church-data-synced', onGroupsUpdated);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('ges-whatsapp-groups-updated', onGroupsUpdated);
      window.removeEventListener('ges-church-data-synced', onGroupsUpdated);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Resolved Broadcast Audience
  const selectedBroadcastGroup = useMemo(
    () =>
      broadcastTargetMode === 'saved_group'
        ? groups.find((g) => g.id === selectedBroadcastGroupId) || null
        : null,
    [broadcastTargetMode, groups, selectedBroadcastGroupId]
  );

  // Matching integrated/saved group for current target (helpful shortcut!)
  const linkedGroupForCurrentTarget = useMemo(() => {
    if (broadcastTargetMode === 'saved_group') return selectedBroadcastGroup;
    if (broadcastTargetMode === 'department') {
      return (
        groups.find(
          (g) =>
            g.audienceScope === 'department' &&
            (g.department || '').toLowerCase() === broadcastDept.toLowerCase()
        ) || null
      );
    }
    if (broadcastTargetMode === 'active_members') {
      return groups.find((g) => g.audienceScope === 'active_members') || null;
    }
    return groups.find((g) => g.audienceScope === 'all_members') || null;
  }, [broadcastTargetMode, broadcastDept, groups, selectedBroadcastGroup]);

  const targetAudienceLabel = useMemo(() => {
    if (broadcastTargetMode === 'saved_group' && selectedBroadcastGroup) {
      return selectedBroadcastGroup.name;
    }
    if (broadcastTargetMode === 'department') return broadcastDept;
    if (broadcastTargetMode === 'active_members') return 'Membres Actifs';
    return `Tous les Membres (${config.acronym || config.churchName})`;
  }, [broadcastTargetMode, selectedBroadcastGroup, broadcastDept, config.acronym, config.churchName]);

  const rawTargetMembers = useMemo(() => {
    if (broadcastTargetMode === 'saved_group') {
      return selectedBroadcastGroup
        ? getEffectiveGroupMembers(selectedBroadcastGroup, allMembers)
        : [];
    }
    return getMembersForAudience(allMembers, broadcastTargetMode, broadcastDept);
  }, [broadcastTargetMode, selectedBroadcastGroup, allMembers, broadcastDept]);

  const membersWithPhone = useMemo(
    () => rawTargetMembers.filter((m) => normalizeWhatsAppPhone(m.phone).length >= 6),
    [rawTargetMembers]
  );
  const membersWithoutPhone = useMemo(
    () => rawTargetMembers.filter((m) => normalizeWhatsAppPhone(m.phone).length < 6),
    [rawTargetMembers]
  );

  const selectedBatchMembers = useMemo(
    () => membersWithPhone.filter((m) => !excludedInBatch[m.id]),
    [membersWithPhone, excludedInBatch]
  );

  const filteredBatchRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return membersWithPhone;
    return membersWithPhone.filter(
      (m) =>
        `${m.firstName} ${m.lastName}`.toLowerCase().includes(q) ||
        (m.phone || '').includes(q) ||
        (m.department || '').toLowerCase().includes(q)
    );
  }, [membersWithPhone, recipientSearch]);

  const sentCount = useMemo(
    () => selectedBatchMembers.filter((m) => sentMemberIds[m.id]).length,
    [selectedBatchMembers, sentMemberIds]
  );

  const nextUnsentMember = useMemo(
    () => selectedBatchMembers.find((m) => !sentMemberIds[m.id]) || null,
    [selectedBatchMembers, sentMemberIds]
  );

  // Preview message for generic share / group paste
  const groupSharePreviewMessage = useMemo(() => {
    const sample: Member = selectedBatchMembers[0] || {
      id: 'sample',
      matricule: 'GES',
      firstName: 'Bien-aimé(e)',
      lastName: '',
      gender: 'M',
      phone: '',
      email: '',
      address: '',
      city: '',
      joinDate: '',
      status: 'actif',
      department: broadcastDept as any,
      cellGroup: '',
      isBaptized: true,
      maritalStatus: 'Autre',
    };
    return renderPersonalizedWhatsAppMessage(
      broadcastMessage,
      sample,
      config,
      linkedGroupForCurrentTarget
    );
  }, [broadcastMessage, selectedBatchMembers, broadcastDept, config, linkedGroupForCurrentTarget]);

  // Filtered groups list
  const filteredGroups = useMemo(() => {
    return groups.filter((g) => {
      if (groupFilter === 'department' && g.audienceScope !== 'department') return false;
      if (
        groupFilter === 'church_wide' &&
        g.audienceScope !== 'active_members' &&
        g.audienceScope !== 'all_members'
      ) {
        return false;
      }
      if (groupFilter === 'integrated' && !g.isExistingGroupIntegrated) return false;
      if (!groupSearch.trim()) return true;
      const q = groupSearch.trim().toLowerCase();
      return (
        g.name.toLowerCase().includes(q) ||
        (g.department || '').toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q)
      );
    });
  }, [groups, groupFilter, groupSearch]);

  const groupFormPreviewMembers = useMemo(
    () =>
      getMembersForAudience(
        allMembers,
        formScope,
        formDept,
        formCustomMemberIds,
        formExcludedMemberIds
      ),
    [allMembers, formScope, formDept, formCustomMemberIds, formExcludedMemberIds]
  );

  if (!isOpen) return null;

  // --- Handlers: Individual ---
  const handleSelectIndivTemplate = (tpl: IndividualTemplate) => {
    setSelectedIndivTemplateId(tpl.id);
    if (currentMember) {
      setIndivMessageBody(tpl.buildText(currentMember, config));
    }
  };

  const handleIndivMemberChange = (newId: string) => {
    setSelectedMemberId(newId);
    const m = allMembers.find((item) => item.id === newId);
    const tpl =
      INDIVIDUAL_TEMPLATES.find((t) => t.id === selectedIndivTemplateId) || INDIVIDUAL_TEMPLATES[0];
    if (m) {
      setIndivMessageBody(tpl.buildText(m, config));
    }
  };

  const handleCopyIndiv = () => {
    navigator.clipboard.writeText(indivMessageBody).catch(() => {});
    setCopiedIndiv(true);
    setTimeout(() => setCopiedIndiv(false), 2000);
  };

  // --- Handlers: Broadcast ---
  const applyBroadcastTarget = (
    mode: 'department' | 'active_members' | 'all_members' | 'saved_group',
    dept?: string,
    groupObj?: WhatsAppGroupRecord | null
  ) => {
    setBroadcastTargetMode(mode);
    if (dept) setBroadcastDept(dept);
    if (groupObj) setSelectedBroadcastGroupId(groupObj.id);
    setSentMemberIds({});
    setExcludedInBatch({});

    const label =
      mode === 'saved_group' && groupObj
        ? groupObj.name
        : mode === 'department'
        ? dept || broadcastDept
        : mode === 'active_members'
        ? 'Membres Actifs'
        : `Tous les Membres (${config.acronym || config.churchName})`;

    const matchingGroup =
      groupObj ||
      (mode === 'department'
        ? groups.find(
            (g) =>
              g.audienceScope === 'department' &&
              (g.department || '').toLowerCase() === (dept || broadcastDept).toLowerCase()
          )
        : mode === 'active_members'
        ? groups.find((g) => g.audienceScope === 'active_members')
        : groups.find((g) => g.audienceScope === 'all_members'));

    const tpl =
      BROADCAST_TEMPLATES.find((t) => t.id === selectedBroadcastTemplateId) ||
      BROADCAST_TEMPLATES[0];
    setBroadcastMessage(tpl.buildText(config, label, matchingGroup?.inviteLink));
  };

  const handleSelectBroadcastTemplate = (tpl: BroadcastTemplate) => {
    setSelectedBroadcastTemplateId(tpl.id);
    setBroadcastMessage(
      tpl.buildText(config, targetAudienceLabel, linkedGroupForCurrentTarget?.inviteLink)
    );
  };

  const insertVariableChip = (token: string) => {
    setBroadcastMessage((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${token}`);
  };

  const recordBroadcastLog = (count: number) => {
    if (!broadcastMessage.trim()) return;
    const saved = StorageService.addWhatsAppBroadcast({
      groupId: linkedGroupForCurrentTarget?.id,
      groupName: linkedGroupForCurrentTarget?.name || targetAudienceLabel,
      audienceScope:
        broadcastTargetMode === 'saved_group' && selectedBroadcastGroup
          ? selectedBroadcastGroup.audienceScope
          : broadcastTargetMode === 'saved_group'
          ? 'custom_selection'
          : broadcastTargetMode,
      audienceLabel: targetAudienceLabel,
      message: broadcastMessage.trim(),
      recipientCount: count,
      sentBy: senderLabel,
    });
    setBroadcastHistory(StorageService.getWhatsAppBroadcasts());
    setGroups(StorageService.getWhatsAppGroups());
    return saved;
  };

  const handleCopyBroadcast = () => {
    navigator.clipboard.writeText(groupSharePreviewMessage).catch(() => {});
    setCopiedBroadcast(true);
    setTimeout(() => setCopiedBroadcast(false), 2000);
    showFeedback('success', 'Message copié ! Vous pouvez le coller directement dans votre groupe WhatsApp.');
  };

  const handleCopyAllNumbers = () => {
    const numbers = selectedBatchMembers
      .map((m) => m.phone.trim())
      .filter(Boolean)
      .join(', ');
    if (!numbers) {
      showFeedback('error', 'Aucun numéro de téléphone valide dans cette sélection.');
      return;
    }
    navigator.clipboard.writeText(numbers).catch(() => {});
    setCopiedNumbers(true);
    setTimeout(() => setCopiedNumbers(false), 2200);
    showFeedback(
      'success',
      `${selectedBatchMembers.length} numéro(s) copié(s) dans le presse-papiers.`
    );
  };

  const handleDownloadVCard = (targetName: string, list: Member[]) => {
    const count = downloadVCardContacts(targetName, list);
    if (count === 0) {
      showFeedback('error', 'Aucun membre de cette liste ne possède un numéro de téléphone valide.');
      return;
    }
    showFeedback(
      'success',
      `Fichier Contacts (${count} fiches .vcf) téléchargé ! Importez-le sur votre téléphone pour créer ou mettre à jour le groupe / liste de diffusion WhatsApp.`
    );
  };

  const handleMarkSent = (memberId: string, done: boolean = true) => {
    setSentMemberIds((prev) => ({ ...prev, [memberId]: done }));
  };

  // --- Handlers: Groups CRUD & Integration ---
  const suggestGroupName = (scope: WhatsAppAudienceScope, dept?: string) => {
    const sigle = (config.acronym || config.churchName || 'Église').trim();
    if (scope === 'department') return `${dept || 'Département'} • ${sigle}`;
    if (scope === 'active_members') return `Membres Actifs • ${sigle}`;
    if (scope === 'all_members') return `Tous les Membres • ${sigle}`;
    return `Groupe Spécial • ${sigle}`;
  };

  const openCreateGroupForm = (integrateExisting: boolean, presetScope?: WhatsAppAudienceScope, presetDept?: string) => {
    const scope = presetScope || 'department';
    const dept = presetDept || availableDepartments[0] || 'Jeunesse (Impact)';
    setEditingGroupId(null);
    setFormIsExisting(integrateExisting);
    setFormScope(scope);
    setFormDept(dept);
    setFormName(integrateExisting ? '' : suggestGroupName(scope, dept));
    setFormDescription('');
    setFormInviteLink('');
    setFormAdminName(config.leadPastor || '');
    setFormAdminPhone(config.phone || '');
    setFormAutoSync(scope !== 'custom_selection');
    setFormCustomMemberIds([]);
    setFormExcludedMemberIds([]);
    setFormMemberPickerSearch('');
    setIsGroupFormOpen(true);
  };

  const openEditGroupForm = (g: WhatsAppGroupRecord) => {
    setEditingGroupId(g.id);
    setFormIsExisting(Boolean(g.isExistingGroupIntegrated));
    setFormScope(g.audienceScope);
    setFormDept(g.department || availableDepartments[0] || 'Jeunesse (Impact)');
    setFormName(g.name);
    setFormDescription(g.description || '');
    setFormInviteLink(g.inviteLink || '');
    setFormAdminName(g.adminName || '');
    setFormAdminPhone(g.adminPhone || '');
    setFormAutoSync(g.autoSyncAudience);
    setFormCustomMemberIds(g.memberIds || []);
    setFormExcludedMemberIds(g.excludedMemberIds || []);
    setFormMemberPickerSearch('');
    setIsGroupFormOpen(true);
  };

  const handleSaveGroupForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim() || suggestGroupName(formScope, formDept);
    const linkCheck = validateWhatsAppInviteUrl(formInviteLink);
    if (!linkCheck.valid) {
      showFeedback('error', linkCheck.error || 'Lien WhatsApp invalide.');
      return;
    }
    if (formIsExisting && !linkCheck.normalizedUrl) {
      showFeedback(
        'error',
        'Pour intégrer un groupe WhatsApp existant, veuillez coller son lien d’invitation (https://chat.whatsapp.com/...).'
      );
      return;
    }

    const effectiveIds = formAutoSync
      ? formCustomMemberIds
      : Array.from(new Set(groupFormPreviewMembers.map((m) => m.id)));

    if (editingGroupId) {
      const existing = groups.find((g) => g.id === editingGroupId);
      if (existing) {
        StorageService.updateWhatsAppGroup({
          ...existing,
          name: cleanName,
          audienceScope: formScope,
          department: formScope === 'department' ? formDept : undefined,
          description: formDescription.trim() || undefined,
          inviteLink: linkCheck.normalizedUrl || undefined,
          isExistingGroupIntegrated: formIsExisting || Boolean(linkCheck.normalizedUrl),
          adminName: formAdminName.trim() || undefined,
          adminPhone: formAdminPhone.trim() || undefined,
          autoSyncAudience: formScope === 'custom_selection' ? false : formAutoSync,
          memberIds: effectiveIds,
          excludedMemberIds: formExcludedMemberIds,
        });
        showFeedback('success', `Groupe « ${cleanName} » mis à jour.`);
      }
    } else {
      StorageService.addWhatsAppGroup({
        name: cleanName,
        audienceScope: formScope,
        department: formScope === 'department' ? formDept : undefined,
        description: formDescription.trim() || undefined,
        inviteLink: linkCheck.normalizedUrl || undefined,
        isExistingGroupIntegrated: formIsExisting || Boolean(linkCheck.normalizedUrl),
        adminName: formAdminName.trim() || undefined,
        adminPhone: formAdminPhone.trim() || undefined,
        autoSyncAudience: formScope === 'custom_selection' ? false : formAutoSync,
        memberIds: effectiveIds,
        excludedMemberIds: formExcludedMemberIds,
      });
      showFeedback(
        'success',
        formIsExisting
          ? `Groupe WhatsApp existant « ${cleanName} » intégré avec succès !`
          : `Groupe WhatsApp « ${cleanName} » créé avec succès !`
      );
    }

    setGroups(StorageService.getWhatsAppGroups());
    setIsGroupFormOpen(false);
  };

  const handleGenerateDepartmentGroups = () => {
    const existingDeptSet = new Set(
      groups
        .filter((g) => g.audienceScope === 'department' && g.department)
        .map((g) => g.department!.trim().toLowerCase())
    );
    let createdCount = 0;

    for (const dept of availableDepartments) {
      const deptMembers = allMembers.filter(
        (m) => (m.department || '').trim().toLowerCase() === dept.toLowerCase()
      );
      if (deptMembers.length === 0) continue;
      if (existingDeptSet.has(dept.toLowerCase())) continue;

      StorageService.addWhatsAppGroup({
        name: suggestGroupName('department', dept),
        audienceScope: 'department',
        department: dept,
        description: `Groupe WhatsApp officiel du département ${dept}`,
        autoSyncAudience: true,
        memberIds: [],
        excludedMemberIds: [],
        adminName: config.leadPastor || undefined,
        adminPhone: config.phone || undefined,
      });
      createdCount++;
    }

    // Also ensure active_members & all_members standard church groups exist if helpful
    const hasActiveGroup = groups.some((g) => g.audienceScope === 'active_members');
    if (!hasActiveGroup && allMembers.some((m) => m.status === 'actif' || m.status === 'ancien')) {
      StorageService.addWhatsAppGroup({
        name: suggestGroupName('active_members'),
        audienceScope: 'active_members',
        description: 'Canal de communication réservé à tous les membres actifs et leaders',
        autoSyncAudience: true,
        memberIds: [],
        excludedMemberIds: [],
        adminName: config.leadPastor || undefined,
        adminPhone: config.phone || undefined,
      });
      createdCount++;
    }

    setGroups(StorageService.getWhatsAppGroups());
    if (createdCount > 0) {
      showFeedback(
        'success',
        `${createdCount} groupe(s) WhatsApp généré(s) et synchronisé(s) automatiquement avec vos départements !`
      );
    } else {
      showFeedback(
        'success',
        'Tous les départements ayant des membres disposent déjà de leur groupe WhatsApp.'
      );
    }
  };

  const handleDeleteGroup = (id: string) => {
    StorageService.deleteWhatsAppGroup(id);
    setGroups(StorageService.getWhatsAppGroups());
    setConfirmDeleteGroupId(null);
    if (selectedBroadcastGroupId === id) {
      setSelectedBroadcastGroupId('');
      setBroadcastTargetMode('department');
    }
    showFeedback('success', 'Groupe WhatsApp retiré de la liste.');
  };

  const handleBroadcastFromGroup = (g: WhatsAppGroupRecord, inviteMode: boolean = false) => {
    setActiveTab('broadcast');
    setBroadcastTargetMode('saved_group');
    setSelectedBroadcastGroupId(g.id);
    setSentMemberIds({});
    setExcludedInBatch({});
    if (inviteMode) {
      const inviteTpl = BROADCAST_TEMPLATES.find((t) => t.id === 'group_invite')!;
      setSelectedBroadcastTemplateId('group_invite');
      setBroadcastMessage(inviteTpl.buildText(config, g.name, g.inviteLink));
    } else {
      const tpl =
        BROADCAST_TEMPLATES.find((t) => t.id === selectedBroadcastTemplateId) ||
        BROADCAST_TEMPLATES[0];
      setBroadcastMessage(tpl.buildText(config, g.name, g.inviteLink));
    }
  };

  const indivCleanPhone = normalizeWhatsAppPhone(currentMember?.phone);
  const indivWhatsAppHref = currentMember
    ? buildWhatsAppDirectUrl(indivMessageBody, currentMember.phone)
    : 'https://wa.me/';
  const indivSmsHref = currentMember?.phone
    ? `sms:${currentMember.phone}?body=${encodeURIComponent(indivMessageBody)}`
    : undefined;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[94vh] my-auto flex flex-col overflow-hidden text-slate-100"
      >
        {/* Top Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate">
                Centre WhatsApp · Envoi Groupé & Groupes
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {config.churchName} · Diffusion par département, membres actifs ou assemblée complète
              </p>
            </div>
          </div>

          {/* Navigation Segmented Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('broadcast')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'broadcast'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Envoi Groupé</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('groups')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'groups'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Groupes WhatsApp</span>
              <span className="text-[11px] font-mono tabular-nums opacity-85">({groups.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('individual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'individual'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Message Individuel</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Inline Feedback Banner */}
        {feedback && (
          <div
            className={`px-5 py-2.5 text-xs font-medium border-b flex items-center justify-between gap-3 shrink-0 ${
              feedback.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-700/60 text-emerald-200'
                : 'bg-rose-950/90 border-rose-700/60 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* TAB 1: BROADCAST / ENVOI GROUPÉ */}
        {activeTab === 'broadcast' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5 text-xs">
            {/* Step 1: Audience Selector */}
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">1. Choisir les destinataires</h3>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    Ciblez un département, les membres actifs, toute l’église ou un groupe WhatsApp enregistré
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-300">
                  <span>
                    <strong className="text-white">{rawTargetMembers.length}</strong> membre(s)
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    <strong className="text-emerald-400">{membersWithPhone.length}</strong> avec téléphone
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => applyBroadcastTarget('department', broadcastDept)}
                  className={`px-3 py-2.5 rounded-lg border text-left font-semibold transition-colors cursor-pointer ${
                    broadcastTargetMode === 'department'
                      ? 'bg-emerald-600/20 border-emerald-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Par Département</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => applyBroadcastTarget('active_members')}
                  className={`px-3 py-2.5 rounded-lg border text-left font-semibold transition-colors cursor-pointer ${
                    broadcastTargetMode === 'active_members'
                      ? 'bg-emerald-600/20 border-emerald-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Membres Actifs</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => applyBroadcastTarget('all_members')}
                  className={`px-3 py-2.5 rounded-lg border text-left font-semibold transition-colors cursor-pointer ${
                    broadcastTargetMode === 'all_members'
                      ? 'bg-emerald-600/20 border-emerald-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Tous les Membres</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const firstGroup = groups[0] || null;
                    if (!firstGroup) {
                      openCreateGroupForm(false, 'department', broadcastDept);
                      setActiveTab('groups');
                      return;
                    }
                    applyBroadcastTarget('saved_group', undefined, firstGroup);
                  }}
                  className={`px-3 py-2.5 rounded-lg border text-left font-semibold transition-colors cursor-pointer ${
                    broadcastTargetMode === 'saved_group'
                      ? 'bg-emerald-600/20 border-emerald-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Groupe Enregistré ({groups.length})</span>
                  </div>
                </button>
              </div>

              {broadcastTargetMode === 'department' && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                  <label className="text-slate-400 font-medium shrink-0">Département ciblé :</label>
                  <select
                    value={broadcastDept}
                    onChange={(e) => applyBroadcastTarget('department', e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold cursor-pointer"
                  >
                    {availableDepartments.map((dept) => {
                      const count = allMembers.filter(
                        (m) => (m.department || '').toLowerCase() === dept.toLowerCase()
                      ).length;
                      return (
                        <option key={dept} value={dept}>
                          {dept} ({count} membre{count > 1 ? 's' : ''})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {broadcastTargetMode === 'saved_group' && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                  <label className="text-slate-400 font-medium shrink-0">Groupe WhatsApp :</label>
                  <select
                    value={selectedBroadcastGroupId}
                    onChange={(e) => {
                      const found = groups.find((g) => g.id === e.target.value) || null;
                      applyBroadcastTarget('saved_group', undefined, found);
                    }}
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold cursor-pointer"
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} · {getWhatsAppScopeLabel(g.audienceScope, g.department)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Linked Group Status Bar */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                {linkedGroupForCurrentTarget ? (
                  <>
                    <div className="text-slate-300 flex items-center gap-2 flex-wrap">
                      <Link2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>
                        Groupe lié : <strong className="text-white">{linkedGroupForCurrentTarget.name}</strong>
                      </span>
                      <span className="text-slate-600">·</span>
                      <span>
                        {linkedGroupForCurrentTarget.inviteLink
                          ? 'Lien WhatsApp actif'
                          : 'Lien WhatsApp non renseigné'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {linkedGroupForCurrentTarget.inviteLink ? (
                        <a
                          href={linkedGroupForCurrentTarget.inviteLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            handleCopyBroadcast();
                            recordBroadcastLog(selectedBatchMembers.length || 1);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Copier & Ouvrir le Groupe</span>
                        </a>
                      ) : (
                        canManageGroups && (
                          <button
                            type="button"
                            onClick={() => {
                              openEditGroupForm(linkedGroupForCurrentTarget);
                              setActiveTab('groups');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold cursor-pointer"
                          >
                            + Ajouter le lien chat.whatsapp.com
                          </button>
                        )
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <span className="text-slate-400">
                      Aucun groupe WhatsApp encore rattaché à « {targetAudienceLabel} ».
                    </span>
                    {canManageGroups && broadcastTargetMode !== 'saved_group' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            openCreateGroupForm(
                              false,
                              broadcastTargetMode,
                              broadcastTargetMode === 'department' ? broadcastDept : undefined
                            );
                            setActiveTab('groups');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold cursor-pointer"
                        >
                          + Créer ce groupe WhatsApp
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            openCreateGroupForm(
                              true,
                              broadcastTargetMode,
                              broadcastTargetMode === 'department' ? broadcastDept : undefined
                            );
                            setActiveTab('groups');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
                        >
                          Intégrer groupe existant
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Step 2: Compose Broadcast Message */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">2. Rédiger le message groupé</h3>
                  <button
                    type="button"
                    onClick={() => setShowHistoryPanel((v) => !v)}
                    className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Historique ({broadcastHistory.length})</span>
                  </button>
                </div>

                {showHistoryPanel && (
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2 max-h-40 overflow-y-auto">
                    {broadcastHistory.length === 0 ? (
                      <p className="text-slate-500 text-[11px]">Aucune diffusion enregistrée pour le moment.</p>
                    ) : (
                      broadcastHistory.slice(0, 8).map((log) => (
                        <div
                          key={log.id}
                          className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800/80 last:border-none last:pb-0"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-white truncate">
                              {log.audienceLabel} · {log.recipientCount} dest.
                            </div>
                            <div className="text-[10.5px] text-slate-400 line-clamp-1">{log.message}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setBroadcastMessage(log.message);
                              setShowHistoryPanel(false);
                            }}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[10px] font-semibold shrink-0 cursor-pointer"
                          >
                            Réutiliser
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {BROADCAST_TEMPLATES.map((tpl) => {
                    const isSel = selectedBroadcastTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectBroadcastTemplate(tpl)}
                        className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          isSel
                            ? 'bg-emerald-600/15 border-emerald-500 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span className="font-semibold text-[11px] block truncate">{tpl.title}</span>
                        <span className="text-[10px] text-slate-500 block truncate">{tpl.category}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 font-medium">
                      Variables de personnalisation :
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {['{prenom}', '{nom}', '{departement}', '{eglise}', '{lien_groupe}'].map((tok) => (
                        <button
                          key={tok}
                          type="button"
                          onClick={() => insertVariableChip(tok)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] cursor-pointer"
                        >
                          +{tok}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={6}
                    value={broadcastMessage}
                    onChange={(e) => setBroadcastMessage(e.target.value)}
                    placeholder="Saisissez votre message pour le département ou l'assemblée..."
                    className="w-full p-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs leading-relaxed focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                {/* Quick Direct Group / Broadcast List Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyBroadcast}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedBroadcast ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedBroadcast ? 'Message copié' : 'Copier le message'}</span>
                  </button>

                  <a
                    href={buildWhatsAppDirectUrl(groupSharePreviewMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => recordBroadcastLog(selectedBatchMembers.length || 1)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Partager dans WhatsApp (Groupe / Diffusion)</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleDownloadVCard(targetAudienceLabel, selectedBatchMembers)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    title="Télécharger la fiche contacts .vcf à importer dans votre téléphone pour créer une liste de diffusion ou un groupe WhatsApp"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Contacts .vcf ({selectedBatchMembers.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyAllNumbers}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedNumbers ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Phone className="w-3.5 h-3.5 text-slate-400" />}
                    <span>{copiedNumbers ? 'Numéros copiés' : 'Copier numéros'}</span>
                  </button>
                </div>
              </div>

              {/* Step 3: Per-Member Personalized Fast Queue */}
              <div className="lg:col-span-5 p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col gap-3 max-h-[430px]">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div>
                    <h3 className="text-sm font-bold text-white">3. Envoi personnalisé ({sentCount}/{selectedBatchMembers.length})</h3>
                    <p className="text-[11px] text-slate-400">
                      Ouvre WhatsApp membre par membre avec son prénom
                    </p>
                  </div>
                  {nextUnsentMember && (
                    <a
                      href={buildWhatsAppDirectUrl(
                        renderPersonalizedWhatsAppMessage(
                          broadcastMessage,
                          nextUnsentMember,
                          config,
                          linkedGroupForCurrentTarget
                        ),
                        nextUnsentMember.phone
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        handleMarkSent(nextUnsentMember.id, true);
                        if (sentCount === 0) recordBroadcastLog(selectedBatchMembers.length);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      <span>Suivant : {nextUnsentMember.firstName}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Progress Bar */}
                {selectedBatchMembers.length > 0 && (
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden shrink-0">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{
                        width: `${Math.round((sentCount / selectedBatchMembers.length) * 100)}%`,
                      }}
                    />
                  </div>
                )}

                <div className="relative shrink-0">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={recipientSearch}
                    onChange={(e) => setRecipientSearch(e.target.value)}
                    placeholder="Filtrer un destinataire..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-800/70 pr-1">
                  {filteredBatchRecipients.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-xs">
                      Aucun membre avec un numéro WhatsApp valide dans cette cible.
                    </div>
                  ) : (
                    filteredBatchRecipients.map((m) => {
                      const isIncluded = !excludedInBatch[m.id];
                      const isSent = Boolean(sentMemberIds[m.id]);
                      const personalized = renderPersonalizedWhatsAppMessage(
                        broadcastMessage,
                        m,
                        config,
                        linkedGroupForCurrentTarget
                      );
                      const href = buildWhatsAppDirectUrl(personalized, m.phone);
                      return (
                        <div
                          key={m.id}
                          className={`py-2 flex items-center justify-between gap-2 ${
                            !isIncluded ? 'opacity-45' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setExcludedInBatch((prev) => ({
                                  ...prev,
                                  [m.id]: !prev[m.id],
                                }))
                              }
                              className="text-slate-400 hover:text-white cursor-pointer shrink-0"
                              title={isIncluded ? 'Exclure de cet envoi' : 'Inclure dans cet envoi'}
                            >
                              {isIncluded ? (
                                <CheckSquare className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-600" />
                              )}
                            </button>
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">
                                {m.firstName} {m.lastName}
                              </div>
                              <div className="text-[10.5px] text-slate-400 font-mono truncate">
                                {m.phone} · {m.department}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isSent && (
                              <button
                                type="button"
                                onClick={() => handleMarkSent(m.id, false)}
                                className="text-[10px] text-emerald-400 font-semibold cursor-pointer"
                                title="Cliquer pour réinitialiser"
                              >
                                Envoyé ✓
                              </button>
                            )}
                            {isIncluded && (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  handleMarkSent(m.id, true);
                                  if (sentCount === 0) recordBroadcastLog(selectedBatchMembers.length);
                                }}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                                  isSent
                                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                }`}
                              >
                                <span>{isSent ? 'Renvoyer' : 'Ouvrir'}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {membersWithoutPhone.length > 0 && (
                  <div className="pt-2 border-t border-slate-800 text-[10.5px] text-amber-300 shrink-0">
                    {membersWithoutPhone.length} membre(s) sans numéro renseigné :{' '}
                    <span className="text-slate-400">
                      {membersWithoutPhone
                        .slice(0, 4)
                        .map((m) => `${m.firstName} ${m.lastName}`)
                        .join(', ')}
                      {membersWithoutPhone.length > 4 ? '...' : ''}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: WHATSAPP GROUPS (CREATE & INTEGRATE EXISTING) */}
        {activeTab === 'groups' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5 text-xs">
            {/* Summary Strip + Create / Integrate Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs text-slate-300 font-mono tabular-nums flex-wrap">
                <span>
                  Total : <strong className="text-white">{groups.length}</strong> groupe(s)
                </span>
                <span className="text-slate-700">·</span>
                <span>
                  Départements :{' '}
                  <strong className="text-white">
                    {groups.filter((g) => g.audienceScope === 'department').length}
                  </strong>
                </span>
                <span className="text-slate-700">·</span>
                <span>
                  Intégrés (lien actif) :{' '}
                  <strong className="text-emerald-400">
                    {groups.filter((g) => Boolean(g.inviteLink)).length}
                  </strong>
                </span>
              </div>

              {canManageGroups && (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openCreateGroupForm(false, 'department')}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Créer un Groupe WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openCreateGroupForm(true, 'department')}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Link2 className="w-4 h-4 text-emerald-400" />
                    <span>Intégrer un Groupe Existant</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerateDepartmentGroups}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="Crée automatiquement les groupes manquants pour chaque département et pour les membres actifs"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Auto-créer par Département</span>
                  </button>
                </div>
              )}
            </div>

            {/* Create / Integrate / Edit Group Form */}
            {isGroupFormOpen && (
              <form
                onSubmit={handleSaveGroupForm}
                className="p-4 sm:p-5 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {editingGroupId
                        ? 'Modifier le Groupe WhatsApp'
                        : formIsExisting
                        ? 'Intégrer un Groupe WhatsApp Déjà Existant'
                        : 'Créer un Nouveau Groupe WhatsApp'}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Associez le groupe à un département, aux membres actifs, à tous les membres ou à une sélection manuelle
                    </p>
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setFormIsExisting(false);
                        if (!editingGroupId && !formName) {
                          setFormName(suggestGroupName(formScope, formDept));
                        }
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        !formIsExisting ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Nouveau Groupe
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormIsExisting(true)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        formIsExisting ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Groupe Existant
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 font-medium mb-1">
                      Audience / Cible du groupe
                    </label>
                    <select
                      value={formScope}
                      onChange={(e) => {
                        const nextScope = e.target.value as WhatsAppAudienceScope;
                        setFormScope(nextScope);
                        if (!editingGroupId && !formIsExisting) {
                          setFormName(suggestGroupName(nextScope, formDept));
                        }
                        setFormAutoSync(nextScope !== 'custom_selection');
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold"
                    >
                      <option value="department">Un Département</option>
                      <option value="active_members">Ensemble des Membres Actifs</option>
                      <option value="all_members">Tous les Membres de l’Église</option>
                      <option value="custom_selection">Sélection Personnalisée</option>
                    </select>
                  </div>

                  {formScope === 'department' && (
                    <div>
                      <label className="block text-[11px] text-slate-400 font-medium mb-1">
                        Département associé
                      </label>
                      <select
                        value={formDept}
                        onChange={(e) => {
                          setFormDept(e.target.value);
                          if (!editingGroupId && !formIsExisting) {
                            setFormName(suggestGroupName('department', e.target.value));
                          }
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold"
                      >
                        {availableDepartments.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className={formScope === 'department' ? '' : 'sm:col-span-2 lg:col-span-2'}>
                    <label className="block text-[11px] text-slate-400 font-medium mb-1">
                      Nom du groupe WhatsApp *
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Ex: Jeunesse Impact · Canal Officiel"
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="lg:col-span-2">
                    <label className="block text-[11px] text-slate-400 font-medium mb-1">
                      Lien d’invitation WhatsApp {formIsExisting ? '*' : '(Optionnel — à coller depuis WhatsApp)'}
                    </label>
                    <input
                      type="url"
                      value={formInviteLink}
                      onChange={(e) => setFormInviteLink(e.target.value)}
                      placeholder="https://chat.whatsapp.com/..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs"
                    />
                    <p className="text-[10.5px] text-slate-500 mt-1">
                      Dans WhatsApp : ouvrez le groupe → Infos du groupe → Inviter via un lien → Copier le lien.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 font-medium mb-1">
                      Responsable / Admin WhatsApp
                    </label>
                    <input
                      type="text"
                      value={formAdminName}
                      onChange={(e) => setFormAdminName(e.target.value)}
                      placeholder="Nom du responsable"
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  <div>
                    <label className="block text-[11px] text-slate-400 font-medium mb-1">
                      Description / Objectif du groupe
                    </label>
                    <input
                      type="text"
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      placeholder="Ex: Annonces officielles, répétitions et prières..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>

                  {formScope !== 'custom_selection' && (
                    <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-900 border border-slate-800 cursor-pointer mt-4 sm:mt-5">
                      <input
                        type="checkbox"
                        checked={formAutoSync}
                        onChange={(e) => setFormAutoSync(e.target.checked)}
                        className="mt-0.5 accent-emerald-500"
                      />
                      <div>
                        <span className="font-semibold text-white block">
                          Synchronisation automatique avec le registre
                        </span>
                        <span className="text-[10.5px] text-slate-400">
                          Inclut automatiquement tout nouveau membre correspondant ({groupFormPreviewMembers.length} membre(s) actuel(s))
                        </span>
                      </div>
                    </label>
                  )}
                </div>

                {/* Custom / Manual Member Selection Preview */}
                <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200">
                      Aperçu des membres du groupe ({groupFormPreviewMembers.length})
                    </span>
                    <input
                      type="text"
                      value={formMemberPickerSearch}
                      onChange={(e) => setFormMemberPickerSearch(e.target.value)}
                      placeholder="Rechercher un membre à ajouter/retirer..."
                      className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-white text-[11px] w-full sm:w-56"
                    />
                  </div>
                  <div className="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                    {allMembers
                      .filter((m) => {
                        const q = formMemberPickerSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          `${m.firstName} ${m.lastName}`.toLowerCase().includes(q) ||
                          (m.department || '').toLowerCase().includes(q)
                        );
                      })
                      .slice(0, 60)
                      .map((m) => {
                        const isMemberInPreview = groupFormPreviewMembers.some((p) => p.id === m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              if (isMemberInPreview) {
                                if (formScope === 'custom_selection') {
                                  setFormCustomMemberIds((prev) => prev.filter((id) => id !== m.id));
                                } else {
                                  setFormExcludedMemberIds((prev) =>
                                    prev.includes(m.id) ? prev : [...prev, m.id]
                                  );
                                  setFormCustomMemberIds((prev) => prev.filter((id) => id !== m.id));
                                }
                              } else {
                                setFormExcludedMemberIds((prev) => prev.filter((id) => id !== m.id));
                                setFormCustomMemberIds((prev) =>
                                  prev.includes(m.id) ? prev : [...prev, m.id]
                                );
                              }
                            }}
                            className={`px-2 py-1 rounded border text-left text-[11px] flex items-center justify-between gap-1 cursor-pointer ${
                              isMemberInPreview
                                ? 'bg-emerald-600/15 border-emerald-500/50 text-white'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span className="truncate">
                              {m.firstName} {m.lastName}
                            </span>
                            <span className="text-[10px] shrink-0">
                              {isMemberInPreview ? '✓' : '+'}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsGroupFormOpen(false)}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                  >
                    {editingGroupId
                      ? 'Enregistrer les modifications'
                      : formIsExisting
                      ? 'Intégrer ce Groupe WhatsApp'
                      : 'Créer ce Groupe WhatsApp'}
                  </button>
                </div>
              </form>
            )}

            {/* Filter & Search Bar for Groups */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg overflow-x-auto">
                {[
                  { id: 'all', label: 'Tous' },
                  { id: 'department', label: 'Départements' },
                  { id: 'church_wide', label: 'Membres Actifs / Tous' },
                  { id: 'integrated', label: 'Groupes Intégrés' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setGroupFilter(f.id as any)}
                    className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                      groupFilter === f.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  placeholder="Rechercher un groupe..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-hidden focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Groups List */}
            {filteredGroups.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <Users className="w-10 h-10 text-slate-600 mx-auto" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white">
                    {groups.length === 0
                      ? 'Aucun groupe WhatsApp créé ou intégré'
                      : 'Aucun groupe ne correspond à ce filtre'}
                  </h4>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Créez vos groupes par département, pour les membres actifs ou tous les membres, ou intégrez un groupe WhatsApp déjà existant avec son lien d’invitation.
                  </p>
                </div>
                {canManageGroups && groups.length === 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleGenerateDepartmentGroups}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                    >
                      Générer automatiquement par Département
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateGroupForm(true, 'department')}
                      className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
                    >
                      Intégrer un groupe existant
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredGroups.map((g) => {
                  const effectiveMembers = getEffectiveGroupMembers(g, allMembers);
                  const phoneMembers = effectiveMembers.filter(
                    (m) => normalizeWhatsAppPhone(m.phone).length >= 6
                  );
                  const isDeleting = confirmDeleteGroupId === g.id;

                  return (
                    <div
                      key={g.id}
                      className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold text-white leading-snug">{g.name}</h4>
                          <span className="text-[11px] font-medium text-slate-400 shrink-0">
                            {g.isExistingGroupIntegrated ? 'Groupe WhatsApp intégré' : 'Groupe GES-E-PRO'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                          <span className="text-emerald-400 font-medium">
                            {getWhatsAppScopeLabel(g.audienceScope, g.department)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {effectiveMembers.length} membres ({phoneMembers.length} avec WhatsApp)
                          </span>
                          {g.autoSyncAudience && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Synchro auto</span>
                            </>
                          )}
                        </div>

                        {g.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-2">{g.description}</p>
                        )}

                        {g.inviteLink ? (
                          <div className="text-[11px] font-mono text-emerald-300/90 truncate pt-0.5">
                            {g.inviteLink}
                          </div>
                        ) : (
                          <div className="text-[11px] text-amber-300/80 pt-0.5">
                            Lien chat.whatsapp.com non encore renseigné
                          </div>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleBroadcastFromGroup(g, false)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            <span>Message Groupé</span>
                          </button>

                          {g.inviteLink && (
                            <>
                              <a
                                href={g.inviteLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold inline-flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Ouvrir</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleBroadcastFromGroup(g, true)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                title="Envoyer le lien d'invitation aux membres de ce groupe"
                              >
                                <UserPlus className="w-3 h-3" />
                                <span>Inviter</span>
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDownloadVCard(g.name, effectiveMembers)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
                            title="Télécharger les contacts (.vcf)"
                          >
                            <Download className="w-3 h-3" />
                            <span>.vcf</span>
                          </button>
                        </div>

                        {canManageGroups && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditGroupForm(g)}
                              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                              title="Modifier ou lier une URL WhatsApp"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            {isDeleting ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteGroup(g.id)}
                                  className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] cursor-pointer"
                                >
                                  Confirmer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteGroupId(null)}
                                  className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[10px] cursor-pointer"
                                >
                                  Non
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteGroupId(g.id)}
                                className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-400 cursor-pointer"
                                title="Supprimer ce groupe"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: INDIVIDUAL MESSAGE */}
        {activeTab === 'individual' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 text-xs">
            {!currentMember ? (
              <div className="p-8 text-center rounded-xl bg-slate-950 border border-slate-800 text-slate-400">
                Aucun membre enregistré dans le registre pour un envoi individuel.
              </div>
            ) : (
              <>
                {allMembers.length > 0 && (
                  <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-slate-400 font-medium">Destinataire :</span>
                    <select
                      value={currentMember.id}
                      onChange={(e) => handleIndivMemberChange(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold cursor-pointer max-w-sm flex-1"
                    >
                      {allMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.firstName} {m.lastName} · {m.department} ({m.phone || 'Sans tél'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-400 block">
                    Modèle pastoral :
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {INDIVIDUAL_TEMPLATES.map((tpl) => {
                      const isSelected = selectedIndivTemplateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleSelectIndivTemplate(tpl)}
                          className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-600/15 border-emerald-500 text-white'
                              : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <span className="font-bold text-xs block truncate">{tpl.title}</span>
                          <span className="text-[10px] text-slate-500 block truncate">
                            {tpl.category}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-400">
                      Message personnalisé :
                    </label>
                    <button
                      type="button"
                      onClick={handleCopyIndiv}
                      className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      {copiedIndiv ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedIndiv ? 'Copié' : 'Copier'}</span>
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={indivMessageBody}
                    onChange={(e) => setIndivMessageBody(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs leading-relaxed focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-emerald-400" />
                    <span className="text-slate-400">Numéro :</span>
                    <strong className="text-white font-mono">
                      {currentMember.phone || 'Non renseigné'}
                    </strong>
                  </div>
                  {!indivCleanPhone && (
                    <span className="text-rose-400 text-[11px]">
                      Veuillez renseigner un numéro valide sur sa fiche membre.
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3 flex-wrap shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
          >
            Fermer
          </button>

          {activeTab === 'individual' && currentMember && (
            <div className="flex items-center gap-2">
              {indivSmsHref ? (
                <a
                  href={indivSmsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4 text-sky-400" />
                  <span>Ouvrir SMS</span>
                </a>
              ) : (
                <span className="px-3 py-2 text-[11px] text-slate-500">SMS indisponible</span>
              )}

              {indivCleanPhone ? (
                <a
                  href={indivWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 shadow-md shadow-emerald-600/20"
                >
                  <Send className="w-4 h-4" />
                  <span>Envoyer sur WhatsApp</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    showFeedback('error', "Ce fidèle n'a pas de numéro de téléphone enregistré.")
                  }
                  className="px-5 py-2 rounded-lg bg-slate-800 text-slate-400 text-xs font-bold inline-flex items-center gap-2 cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                  <span>Numéro manquant</span>
                </button>
              )}
            </div>
          )}

          {activeTab !== 'individual' && (
            <div className="text-[11px] text-slate-400">
              {activeTab === 'broadcast'
                ? `${selectedBatchMembers.length} destinataire(s) prêt(s) · ${sentCount} envoyé(s)`
                : `${groups.length} groupe(s) WhatsApp synchronisé(s) avec l’équipe`}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
