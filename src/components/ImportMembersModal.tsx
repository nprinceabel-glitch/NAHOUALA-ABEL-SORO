import React, { useState, useMemo, useRef } from 'react';
import { Member, MemberStatus, Department } from '../types';
import { getRecommendedDepartmentByAgeAndGender } from '../lib/ageGroups';
import {
  X,
  Upload,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Download,
  Trash2,
  Users,
  Copy,
  Sparkles,
  Check,
  HelpCircle,
  Phone,
  BookOpen,
} from 'lucide-react';

interface ImportMembersModalProps {
  isOpen: boolean;
  existingMembers: Member[];
  onClose: () => void;
  onImport: (newMembers: Omit<Member, 'id' | 'matricule'>[]) => void;
}

const DEPARTMENTS: Department[] = [
  'Pastorale',
  'Intercession & Délivrance',
  'Louange & Adoration',
  'Protocole & Accueil',
  'Médias & Communication',
  'École du Dimanche (Enfants)',
  'Jeunesse (Impact)',
  'Département des Femmes',
  'Département des Hommes',
  'Action Sociale & Diaconat',
];

const CELL_GROUPS = [
  'Cellule Béthel - Riviera',
  'Cellule Victoire - Angré',
  'Cellule Sion - Yopougon',
  'Cellule Grâce - Marcory',
  'Cellule Réveil - Koumassi',
  'Cellule Espoir - Abobo',
  'Cellule Schékina - Deux Plateaux',
  'Autre / Nouvelle Cellule',
];

const AVATAR_COLORS = [
  'bg-blue-600',
  'bg-indigo-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-rose-600',
  'bg-purple-600',
  'bg-teal-600',
  'bg-slate-700',
];

export interface ParsedContactRow {
  tempId: string;
  selected: boolean;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  gender: 'M' | 'F';
  birthDate?: string;
  department: Department;
  isAutoDepartment?: boolean;
  cellGroup: string;
  city: string;
  profession?: string;
  address: string;
  status: MemberStatus;
  isBaptized: boolean;
  maritalStatus: 'Célibataire' | 'Marié(e)' | 'Veuf/Veuve' | 'Autre';
  duplicateWith?: Member;
  hasErrors?: boolean;
  errorReason?: string;
}

export const ImportMembersModal: React.FC<ImportMembersModalProps> = ({
  isOpen,
  existingMembers,
  onClose,
  onImport,
}) => {
  const [activeTab, setActiveTab] = useState<'file' | 'paste' | 'contacts'>('file');
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [contactPickerError, setContactPickerError] = useState<string | null>(null);
  
  // Default values options for imported records
  const [defaultStatus, setDefaultStatus] = useState<MemberStatus>('nouveau');
  const [defaultDepartment, setDefaultDepartment] = useState<'auto' | Department>('auto');
  const [defaultCellGroup, setDefaultCellGroup] = useState<string>('Cellule Béthel - Riviera');
  const [defaultCity, setDefaultCity] = useState<string>('Abidjan');
  const [skipDuplicates, setSkipDuplicates] = useState<boolean>(true);

  // Parsed rows
  const [parsedRows, setParsedRows] = useState<ParsedContactRow[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Generate and download a sample CSV file
  const handleDownloadSampleCSV = () => {
    const headers = [
      'Nom',
      'Prénom',
      'Genre',
      'Profession',
      'Téléphone',
      'Email',
      'Département',
      'Cellule',
      'Statut',
      'Baptisé',
      'Ville',
      'Adresse',
    ];

    const sampleData = [
      [
        'Kouassi',
        'Ange Emmanuel',
        'M',
        'Architecte',
        '+225 07 48 22 10 01',
        'ange.kouassi@email.ci',
        'Louange & Adoration',
        'Cellule Béthel - Riviera',
        'actif',
        'Oui',
        'Abidjan',
        'Riviera Bonoumin',
      ],
      [
        'Konan',
        'Ahou Marie-Grace',
        'F',
        'Pharmacienne',
        '+225 05 77 34 56 12',
        'marie.konan@email.ci',
        'Protocole & Accueil',
        'Cellule Victoire - Angré',
        'nouveau',
        'Oui',
        'Abidjan',
        'Angré 8ème Tranche',
      ],
      [
        'Traoré',
        'Ibrahim Moïse',
        'M',
        'Étudiant',
        '+225 01 02 44 88 90',
        'moise.traore@email.ci',
        'Intercession & Délivrance',
        'Cellule Sion - Yopougon',
        'visiteur',
        'Non',
        'Abidjan',
        'Yopougon Maroc',
      ],
    ];

    const csvContent = '\uFEFF' + [headers.join(';'), ...sampleData.map((r) => r.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Modele_Import_Membres_MIDF.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Helper to normalize phone for comparison
  const normalizePhone = (phoneStr: string): string => {
    return phoneStr.replace(/[\s\-().]/g, '').trim();
  };

  // Check if a contact is duplicate with an existing member
  const findDuplicateMember = (phone: string, email: string, firstName: string, lastName: string): Member | undefined => {
    const cleanPhone = normalizePhone(phone);
    const cleanEmail = email.trim().toLowerCase();
    const cleanFull = `${firstName.trim().toLowerCase()} ${lastName.trim().toLowerCase()}`;

    return existingMembers.find((m) => {
      if (cleanPhone && cleanPhone.length >= 8 && normalizePhone(m.phone).includes(cleanPhone)) {
        return true;
      }
      if (cleanEmail && m.email && m.email.trim().toLowerCase() === cleanEmail) {
        return true;
      }
      if (
        cleanFull.length > 5 &&
        `${m.firstName.trim().toLowerCase()} ${m.lastName.trim().toLowerCase()}` === cleanFull
      ) {
        return true;
      }
      return false;
    });
  };

  // Core parsing engine
  const parseRawText = (rawContent: string) => {
    if (!rawContent || !rawContent.trim()) {
      setParsedRows([]);
      return;
    }

    // Split lines
    const lines = rawContent
      .split(/\r\n|\n|\r/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      setParsedRows([]);
      return;
    }

    // Determine delimiter (; , or \t)
    const firstLine = lines[0];
    let delimiter = ';';
    if (firstLine.includes(';') && (firstLine.split(';').length >= firstLine.split(',').length)) {
      delimiter = ';';
    } else if (firstLine.includes('\t')) {
      delimiter = '\t';
    } else if (firstLine.includes(',')) {
      delimiter = ',';
    }

    // Helper to split CSV row taking quotes into account
    const splitCSVLine = (line: string, delim: string): string[] => {
      const result: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === delim && !inQuotes) {
          result.push(cur.trim().replace(/^"|"$/g, '').trim());
          cur = '';
        } else {
          cur += char;
        }
      }
      result.push(cur.trim().replace(/^"|"$/g, '').trim());
      return result;
    };

    const firstCells = splitCSVLine(firstLine, delimiter).map((c) =>
      c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
    );

    // Detect if first line is a header
    const hasHeader = firstCells.some((c) =>
      ['nom', 'prenom', 'first', 'last', 'phone', 'telephone', 'tel', 'contact', 'email', 'statut'].some(
        (keyword) => c.includes(keyword)
      )
    );

    // Map column indices
    let colIndex = {
      nom: -1,
      prenom: -1,
      nomComplet: -1,
      genre: -1,
      birthDate: -1,
      profession: -1,
      phone: -1,
      email: -1,
      dept: -1,
      cellule: -1,
      statut: -1,
      baptise: -1,
      ville: -1,
      adresse: -1,
    };

    if (hasHeader) {
      firstCells.forEach((c, idx) => {
        if (c === 'nom' || c.includes('nom de famille') || c === 'last name' || c === 'lastname') {
          colIndex.nom = idx;
        } else if (c === 'prenom' || c === 'prenoms' || c.includes('first name') || c === 'firstname') {
          colIndex.prenom = idx;
        } else if (c.includes('nom complet') || c.includes('nom et prenom') || c === 'full name' || c === 'nom_prenoms') {
          colIndex.nomComplet = idx;
        } else if (c.includes('genre') || c.includes('sexe') || c.includes('civilite')) {
          colIndex.genre = idx;
        } else if (c.includes('naissance') || c.includes('birth') || c === 'dob' || c === 'age') {
          colIndex.birthDate = idx;
        } else if (c.includes('profession') || c.includes('metier') || c.includes('travail') || c.includes('emploi') || c.includes('job') || c.includes('occupation')) {
          colIndex.profession = idx;
        } else if (
          c.includes('tel') ||
          c.includes('phone') ||
          c.includes('mobile') ||
          c.includes('contact') ||
          c.includes('numero') ||
          c.includes('cel')
        ) {
          colIndex.phone = idx;
        } else if (c.includes('email') || c.includes('courriel') || c.includes('mail')) {
          colIndex.email = idx;
        } else if (c.includes('dept') || c.includes('departement') || c.includes('ministere') || c.includes('service')) {
          colIndex.dept = idx;
        } else if (c.includes('cellule') || c.includes('groupe') || c.includes('secteur') || c.includes('quartier')) {
          colIndex.cellule = idx;
        } else if (c.includes('statut') || c.includes('etat')) {
          colIndex.statut = idx;
        } else if (c.includes('baptis') || c.includes('bapteme')) {
          colIndex.baptise = idx;
        } else if (c.includes('ville') || c.includes('commune')) {
          colIndex.ville = idx;
        } else if (c.includes('adresse') || c.includes('domicile') || c.includes('habitation')) {
          colIndex.adresse = idx;
        }
      });
    }

    const dataLines = hasHeader ? lines.slice(1) : lines;
    const parsed: ParsedContactRow[] = [];

    dataLines.forEach((line, lineIndex) => {
      const cells = splitCSVLine(line, delimiter);
      if (cells.length === 0 || cells.every((c) => !c.trim())) return;

      let lastName = '';
      let firstName = '';
      let phone = '';
      let email = '';
      let gender: 'M' | 'F' = 'M';
      let birthDate: string = '';
      let explicitDepartment: Department | null = null;
      let cellGroup: string = defaultCellGroup;
      let city: string = defaultCity;
      let profession: string = '';
      let address: string = '';
      let status: MemberStatus = defaultStatus;
      let isBaptized: boolean = true;
      let maritalStatus: 'Célibataire' | 'Marié(e)' | 'Veuf/Veuve' | 'Autre' = 'Marié(e)';

      if (hasHeader) {
        if (colIndex.nomComplet >= 0 && cells[colIndex.nomComplet]) {
          const parts = cells[colIndex.nomComplet].trim().split(/\s+/);
          lastName = parts[0] || '';
          firstName = parts.slice(1).join(' ') || '';
        } else {
          lastName = colIndex.nom >= 0 && cells[colIndex.nom] ? cells[colIndex.nom] : '';
          firstName = colIndex.prenom >= 0 && cells[colIndex.prenom] ? cells[colIndex.prenom] : '';
        }

        if (colIndex.phone >= 0 && cells[colIndex.phone]) {
          phone = cells[colIndex.phone].trim();
        }
        if (colIndex.email >= 0 && cells[colIndex.email]) {
          email = cells[colIndex.email].trim();
        }
        if (colIndex.genre >= 0 && cells[colIndex.genre]) {
          const gVal = cells[colIndex.genre].toUpperCase().trim();
          if (gVal.startsWith('F') || gVal.includes('FEM') || gVal === 'MME' || gVal === 'MLLE') {
            gender = 'F';
          } else {
            gender = 'M';
          }
        }
        if (colIndex.birthDate >= 0 && cells[colIndex.birthDate]) {
          birthDate = cells[colIndex.birthDate].trim();
        }
        if (colIndex.dept >= 0 && cells[colIndex.dept]) {
          const val = cells[colIndex.dept].trim();
          const match = DEPARTMENTS.find((d) => d.toLowerCase() === val.toLowerCase()) ||
            DEPARTMENTS.find((d) => d.toLowerCase().includes(val.toLowerCase()) || val.toLowerCase().includes(d.toLowerCase()));
          if (match) explicitDepartment = match;
        }
        if (colIndex.cellule >= 0 && cells[colIndex.cellule]) {
          const val = cells[colIndex.cellule].trim();
          const match = CELL_GROUPS.find((cg) => cg.toLowerCase().includes(val.toLowerCase()));
          cellGroup = match || val;
        }
        if (colIndex.statut >= 0 && cells[colIndex.statut]) {
          const val = cells[colIndex.statut].toLowerCase().trim();
          if (['actif', 'nouveau', 'visiteur', 'ancien', 'inactif'].includes(val)) {
            status = val as MemberStatus;
          }
        }
        if (colIndex.baptise >= 0 && cells[colIndex.baptise]) {
          const val = cells[colIndex.baptise].toLowerCase().trim();
          isBaptized = ['oui', 'yes', 'true', '1', 'vrai', 'o'].includes(val);
        }
        if (colIndex.ville >= 0 && cells[colIndex.ville]) {
          city = cells[colIndex.ville].trim();
        }
        if (colIndex.profession >= 0 && cells[colIndex.profession]) {
          profession = cells[colIndex.profession].trim();
        }
        if (colIndex.adresse >= 0 && cells[colIndex.adresse]) {
          address = cells[colIndex.adresse].trim();
        }
      } else {
        // Fallback positional guessing
        // Common layout 1: Nom, Prénom, Téléphone, Email...
        // Common layout 2: Nom Complet, Téléphone, Email...
        if (cells.length === 1) {
          // Might be line format: "Nom Prénom - 0707070707"
          const dashParts = cells[0].split(/[-–:]/);
          if (dashParts.length >= 2) {
            const namePart = dashParts[0].trim().split(/\s+/);
            lastName = namePart[0] || '';
            firstName = namePart.slice(1).join(' ') || '';
            phone = dashParts[1].trim();
          } else {
            const parts = cells[0].trim().split(/\s+/);
            lastName = parts[0] || 'Inconnu';
            firstName = parts.slice(1).join(' ') || '';
          }
        } else if (cells.length >= 2) {
          // Check if cell 1 or 2 looks like a phone number
          const isPhone = (str: string) => /^[\d\s+()\-]{7,}$/.test(str.trim());
          const isMail = (str: string) => str.includes('@');

          if (isPhone(cells[1])) {
            // format: Nom [Prénom], Téléphone
            const nameParts = cells[0].trim().split(/\s+/);
            lastName = nameParts[0] || '';
            firstName = nameParts.slice(1).join(' ') || '';
            phone = cells[1].trim();
            if (cells[2] && isMail(cells[2])) email = cells[2].trim();
          } else if (cells.length >= 3 && isPhone(cells[2])) {
            // format: Nom, Prénom, Téléphone
            lastName = cells[0].trim();
            firstName = cells[1].trim();
            phone = cells[2].trim();
            if (cells[3] && isMail(cells[3])) email = cells[3].trim();
          } else {
            lastName = cells[0].trim();
            firstName = cells[1] ? cells[1].trim() : '';
            if (cells[2]) phone = cells[2].trim();
            if (cells[3] && isMail(cells[3])) email = cells[3].trim();
          }
        }
      }

      // If both names empty, skip
      if (!lastName && !firstName && !phone) return;

      // Fallbacks if one is missing
      if (!lastName && firstName) {
        const parts = firstName.split(/\s+/);
        lastName = parts[0];
        firstName = parts.slice(1).join(' ');
      }
      if (!firstName && lastName && lastName.includes(' ')) {
        const parts = lastName.split(/\s+/);
        lastName = parts[0];
        firstName = parts.slice(1).join(' ');
      }
      if (!lastName) lastName = 'Membre';

      // Check duplicates
      const dupMember = findDuplicateMember(phone, email, firstName, lastName);
      const isSelected = skipDuplicates && dupMember ? false : true;

      const resolvedDepartment: Department =
        explicitDepartment ||
        (defaultDepartment === 'auto'
          ? getRecommendedDepartmentByAgeAndGender({ birthDate: birthDate || undefined, gender })
          : defaultDepartment);

      parsed.push({
        tempId: `tmp-${lineIndex}-${Date.now()}`,
        selected: isSelected,
        firstName,
        lastName,
        phone,
        email,
        gender,
        birthDate: birthDate || undefined,
        department: resolvedDepartment,
        isAutoDepartment: !explicitDepartment,
        cellGroup,
        city: city || defaultCity,
        profession: profession || undefined,
        address,
        status,
        isBaptized,
        maritalStatus,
        duplicateWith: dupMember,
        hasErrors: !phone && !email,
        errorReason: !phone && !email ? 'Aucun contact (téléphone ou email)' : undefined,
      });
    });

    setParsedRows(parsed);
  };

  // Parse vCard format (exported from Google Contacts or iOS/Android)
  const parseVCard = (vcardText: string) => {
    const cards = vcardText.split(/BEGIN:VCARD/i).filter((c) => c.trim().length > 0);
    const rows: ParsedContactRow[] = [];

    cards.forEach((card, index) => {
      let fn = '';
      let ln = '';
      let phone = '';
      let email = '';
      let city = defaultCity;

      const lines = card.split(/\r?\n/);
      for (const line of lines) {
        if (line.toUpperCase().startsWith('FN:') || line.toUpperCase().startsWith('FN;')) {
          const val = line.substring(line.indexOf(':') + 1).trim();
          const parts = val.split(' ');
          if (parts.length >= 2) {
            ln = parts[parts.length - 1];
            fn = parts.slice(0, parts.length - 1).join(' ');
          } else {
            fn = val;
            ln = 'GES';
          }
        } else if (line.toUpperCase().startsWith('N:') || line.toUpperCase().startsWith('N;')) {
          const val = line.substring(line.indexOf(':') + 1).trim();
          const nParts = val.split(';');
          if (nParts[0]) ln = nParts[0].trim();
          if (nParts[1] && !fn) fn = nParts[1].trim();
        } else if (line.toUpperCase().startsWith('TEL') && !phone) {
          phone = line.substring(line.indexOf(':') + 1).trim();
        } else if (line.toUpperCase().startsWith('EMAIL') && !email) {
          email = line.substring(line.indexOf(':') + 1).trim();
        } else if (line.toUpperCase().startsWith('ADR')) {
          const val = line.substring(line.indexOf(':') + 1).trim();
          const adrParts = val.split(';');
          if (adrParts[3]) city = adrParts[3].trim();
        }
      }

      if (fn || ln || phone || email) {
        const dup = findDuplicateMember(phone, email, fn || 'Fidèle', ln || 'GES');
        rows.push({
          tempId: `vcard-${Date.now()}-${index}`,
          selected: !dup || !skipDuplicates,
          firstName: fn || 'Fidèle',
          lastName: ln || 'GES',
          phone,
          email,
          gender: 'M',
          department:
            defaultDepartment === 'auto'
              ? getRecommendedDepartmentByAgeAndGender({ gender: 'M' })
              : defaultDepartment,
          isAutoDepartment: true,
          cellGroup: defaultCellGroup,
          city,
          address: 'Import Contact Google / Téléphone',
          status: defaultStatus,
          isBaptized: true,
          maritalStatus: 'Célibataire',
          duplicateWith: dup,
          hasErrors: !phone && !email,
          errorReason: !phone && !email ? 'Aucun numéro ni email' : undefined,
        });
      }
    });

    if (rows.length > 0) {
      setParsedRows(rows);
      setFileName(`Carnet Contacts (${rows.length} contacts détectés)`);
    } else {
      setContactPickerError("Aucun contact valide détecté dans le fichier vCard.");
    }
  };

  // Direct Mobile Device Contact Picker API (Chrome Android / Mobile Safari / PWA)
  const handleOpenPhoneContacts = async () => {
    setContactPickerError(null);
    if ('contacts' in navigator && 'select' in (navigator as any).contacts) {
      try {
        const props = ['name', 'tel', 'email'];
        const opts = { multiple: true };
        const contacts = await (navigator as any).contacts.select(props, opts);
        
        if (contacts && contacts.length > 0) {
          const rows: ParsedContactRow[] = contacts.map((c: any, index: number) => {
            const rawName = (c.name && c.name[0]) ? c.name[0].trim() : 'Contact';
            const parts = rawName.split(' ');
            const firstName = parts.length > 1 ? parts.slice(0, -1).join(' ') : rawName;
            const lastName = parts.length > 1 ? parts[parts.length - 1] : 'GES';
            const phone = (c.tel && c.tel[0]) ? c.tel[0].trim() : '';
            const email = (c.email && c.email[0]) ? c.email[0].trim() : '';
            const dup = findDuplicateMember(phone, email, firstName, lastName);

            return {
              tempId: `mobile-contact-${Date.now()}-${index}`,
              selected: !dup || !skipDuplicates,
              firstName,
              lastName,
              phone,
              email,
              gender: 'M',
              department:
                defaultDepartment === 'auto'
                  ? getRecommendedDepartmentByAgeAndGender({ gender: 'M' })
                  : defaultDepartment,
              isAutoDepartment: true,
              cellGroup: defaultCellGroup,
              city: defaultCity,
              address: 'Répertoire Téléphone Mobile',
              status: defaultStatus,
              isBaptized: true,
              maritalStatus: 'Célibataire',
              duplicateWith: dup,
              hasErrors: !phone && !email,
              errorReason: !phone && !email ? 'Aucun numéro ni email' : undefined,
            };
          });

          setParsedRows(rows);
          setFileName(`Répertoire Téléphone (${rows.length} contacts sélectionnés)`);
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setContactPickerError("Impossible d'accéder au carnet : " + (err.message || 'Autorisation refusée'));
        }
      }
    } else {
      setContactPickerError(
        "L'accès direct au carnet d'adresses nécessite un smartphone Android/Chrome compatible ou l'application installée en PWA. Vous pouvez utiliser le bouton 'Importer fichier vCard (.vcf)' ou le fichier CSV exporté depuis Google Contacts."
      );
    }
  };

  // Handle file drop / select
  const handleFile = (file: File) => {
    setFileName(`${file.name} (${(file.size / 1024).toFixed(1)} Ko)`);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (text) {
        if (file.name.toLowerCase().endsWith('.vcf') || text.includes('BEGIN:VCARD')) {
          parseVCard(text);
        } else {
          parseRawText(text);
        }
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  // Toggle selection
  const handleToggleRow = (tempId: string) => {
    setParsedRows((prev) =>
      prev.map((r) => (r.tempId === tempId ? { ...r, selected: !r.selected } : r))
    );
  };

  const handleToggleAll = () => {
    const allSelected = parsedRows.every((r) => r.selected);
    setParsedRows((prev) => prev.map((r) => ({ ...r, selected: !allSelected })));
  };

  const handleDeleteRow = (tempId: string) => {
    setParsedRows((prev) => prev.filter((r) => r.tempId !== tempId));
  };

  // Filtered rows for preview
  const filteredRows = useMemo(() => {
    if (!searchTerm.trim()) return parsedRows;
    const s = searchTerm.toLowerCase();
    return parsedRows.filter(
      (r) =>
        r.firstName.toLowerCase().includes(s) ||
        r.lastName.toLowerCase().includes(s) ||
        r.phone.toLowerCase().includes(s) ||
        r.email.toLowerCase().includes(s) ||
        r.department.toLowerCase().includes(s)
    );
  }, [parsedRows, searchTerm]);

  // Statistics
  const totalCount = parsedRows.length;
  const selectedCount = parsedRows.filter((r) => r.selected).length;
  const duplicateCount = parsedRows.filter((r) => !!r.duplicateWith).length;

  // Execute import
  const handleConfirmImport = () => {
    const toImport = parsedRows.filter((r) => r.selected);
    if (toImport.length === 0) return;

    const formattedMembers: Omit<Member, 'id' | 'matricule'>[] = toImport.map((r, i) => ({
      firstName: r.firstName.trim() || 'Fidèle',
      lastName: r.lastName.trim().toUpperCase() || 'MIDF',
      gender: r.gender,
      birthDate: r.birthDate || undefined,
      phone: r.phone.trim(),
      email: r.email.trim(),
      address: r.address.trim() || 'Non renseignée',
      city: r.city.trim() || defaultCity,
      profession: r.profession?.trim() || undefined,
      joinDate: new Date().toISOString().slice(0, 10),
      status: r.status,
      department: r.department,
      cellGroup: r.cellGroup,
      isBaptized: r.isBaptized,
      maritalStatus: r.maritalStatus,
      avatarBg: AVATAR_COLORS[i % AVATAR_COLORS.length],
      pastoralNotes: `Membre importé par lot le ${new Date().toLocaleDateString('fr-FR')}`,
    }));

    onImport(formattedMembers);
    onClose();
  };

  // Sample paste text filler
  const handleInsertSampleText = () => {
    const sample = `Kouamé;Jean-Baptiste;M;Professeur d'Université;+225 07 11 22 33 44;jb.kouame@midf.ci;Louange & Adoration;Cellule Béthel - Riviera;actif;Oui;Abidjan;Riviera 2
Yao;Affoué Chantal;F;Commerçante;+225 05 99 88 77 66;chantal.yao@midf.ci;Département des Femmes;Cellule Victoire - Angré;actif;Oui;Abidjan;Angré
N'Dri;Koffi David;M;Étudiant en Informatique;+225 01 44 55 66 77;david.ndri@midf.ci;Jeunesse (Impact);Cellule Sion - Yopougon;nouveau;Non;Abidjan;Yopougon
Bakayoko;Fatou Rebecca;F;Secrétaire Médicale;+225 07 20 30 40 50;rebecca.bakayoko@midf.ci;Protocole & Accueil;Cellule Grâce - Marcory;visiteur;Non;Abidjan;Marcory`;
    setPastedText(sample);
    parseRawText(sample);
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-serif flex items-center gap-2">
                Importer des Contacts & Membres
                <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold bg-amber-500 text-slate-950">
                  Import CSV & Excel
                </span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Insérez facilement plusieurs fidèles à partir d'un fichier tableur ou d'une liste copiée
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadSampleCSV}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-amber-200 transition-colors border border-amber-300/30"
              title="Télécharger un modèle de tableau prêt à remplir"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Modèle CSV</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Method Selector Tabs */}
          <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('file')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'file'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>Fichier CSV / Excel / TXT</span>
              </button>

              <button
                onClick={() => setActiveTab('paste')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'paste'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Copy className="w-4 h-4 text-amber-600" />
                <span>Copier-Coller du Texte</span>
              </button>

              <button
                onClick={() => setActiveTab('contacts')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'contacts'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Phone className="w-4 h-4 text-sky-600" />
                <span>Contacts Téléphone / Google</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="sm:hidden">
                <button
                  onClick={handleDownloadSampleCSV}
                  className="flex items-center gap-1 text-amber-700 underline font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> Modèle CSV
                </button>
              </span>
              <span className="hidden md:inline-flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-slate-400" /> Séparateurs acceptés : point-virgule (;), virgule (,), tabulation
              </span>
            </div>
          </div>

          {/* Tab 1: File Upload */}
          {activeTab === 'file' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv, .txt, .tsv, text/csv, text/plain, application/vnd.ms-excel"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFile(e.target.files[0]);
                  }
                }}
              />

              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                  dragActive
                    ? 'border-amber-500 bg-amber-50/50 scale-[0.99]'
                    : 'border-slate-300 hover:border-amber-500 hover:bg-slate-50/70'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-7 h-7 stroke-[2]" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  {fileName ? fileName : 'Glissez-déposez votre fichier ici, ou cliquez pour parcourir'}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Format CSV (recommandé avec point-virgule ou virgule) exporté depuis Excel, Google Sheets, WhatsApp ou votre ancien répertoire paroissial.
                </p>

                {fileName && (
                  <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Fichier analysé avec succès
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Copy Paste */}
          {activeTab === 'paste' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-amber-600" />
                  Collez vos lignes de contacts :
                </label>
                <button
                  type="button"
                  onClick={handleInsertSampleText}
                  className="text-amber-700 hover:text-amber-800 font-semibold flex items-center gap-1 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Insérer un exemple de test
                </button>
              </div>

              <textarea
                value={pastedText}
                onChange={(e) => {
                  setPastedText(e.target.value);
                  parseRawText(e.target.value);
                }}
                rows={5}
                placeholder={`Exemple :\nNom;Prénom;Téléphone;Email;Département\nKouassi;Ange;+225 07 11 22 33 44;ange@midf.ci;Louange & Adoration\nKonan;Marie;+225 05 99 88 77 66;marie@midf.ci;Protocole & Accueil`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none"
              />
              <p className="text-[11px] text-slate-500">
                Astuce : Vous pouvez copier des lignes directement depuis une feuille Excel / Google Sheets et les coller ici.
              </p>
            </div>
          )}

          {/* Tab 3: Phone & Google Contacts */}
          {activeTab === 'contacts' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Direct Mobile Picker */}
                <div className="p-4 rounded-2xl border-2 border-sky-200 bg-sky-50/40 flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center mb-3">
                      <Phone className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-800">
                      Carnet de Contacts du Téléphone
                    </h4>
                    <p className="text-xs text-slate-600 mt-1">
                      Accédez directement au répertoire téléphonique de votre smartphone Android / PWA pour sélectionner un ou plusieurs fidèles en un clic.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenPhoneContacts}
                    className="mt-4 w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Sélectionner depuis le Téléphone</span>
                  </button>
                </div>

                {/* Google Contacts & vCard / VCF Import */}
                <div className="p-4 rounded-2xl border-2 border-amber-200 bg-amber-50/40 flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center mb-3">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-800">
                      Google Contacts (Fichier .VCF ou CSV)
                    </h4>
                    <p className="text-xs text-slate-600 mt-1">
                      Sur <strong>contacts.google.com</strong>, cliquez sur <em>Exporter</em> puis choisissez <strong>vCard</strong> ou <strong>Google CSV</strong>. Glissez ou ouvrez le fichier ici.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Choisir fichier Google Contacts (.vcf / .csv)</span>
                  </button>
                </div>
              </div>

              {contactPickerError && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold mb-0.5">Information Carnet de Contacts</div>
                    <div className="text-slate-600">{contactPickerError}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Global Defaults & Options */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-3">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <span>Paramètres par défaut pour les champs non renseignés :</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Statut par défaut
                </label>
                <select
                  value={defaultStatus}
                  onChange={(e) => {
                    const st = e.target.value as MemberStatus;
                    setDefaultStatus(st);
                    if (parsedRows.length > 0) {
                      setParsedRows((prev) =>
                        prev.map((r) => ({ ...r, status: r.status === 'nouveau' ? st : r.status }))
                      );
                    }
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                >
                  <option value="nouveau">Nouveau Converti / Arrivant</option>
                  <option value="actif">Membre Actif</option>
                  <option value="visiteur">Visiteur</option>
                  <option value="ancien">Ancien / Responsable</option>
                  <option value="inactif">Inactif</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Département par défaut
                </label>
                <select
                  value={defaultDepartment}
                  onChange={(e) => {
                    const d = e.target.value as 'auto' | Department;
                    setDefaultDepartment(d);
                    if (parsedRows.length > 0) {
                      setParsedRows((prev) =>
                        prev.map((r) =>
                          r.isAutoDepartment !== false
                            ? {
                                ...r,
                                department:
                                  d === 'auto'
                                    ? getRecommendedDepartmentByAgeAndGender({
                                        birthDate: r.birthDate,
                                        gender: r.gender,
                                      })
                                    : d,
                              }
                            : r
                        )
                      );
                    }
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                >
                  <option value="auto">Automatique selon âge & sexe (Recommandé)</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Cellule de maison par défaut
                </label>
                <select
                  value={defaultCellGroup}
                  onChange={(e) => {
                    const c = e.target.value;
                    setDefaultCellGroup(c);
                    if (parsedRows.length > 0) {
                      setParsedRows((prev) =>
                        prev.map((r) => ({
                          ...r,
                          cellGroup: r.cellGroup === 'Cellule Béthel - Riviera' ? c : r.cellGroup,
                        }))
                      );
                    }
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                >
                  {CELL_GROUPS.map((cg) => (
                    <option key={cg} value={cg}>
                      {cg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Ville de résidence
                </label>
                <input
                  type="text"
                  value={defaultCity}
                  onChange={(e) => setDefaultCity(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-700">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setSkipDuplicates(val);
                    if (val) {
                      setParsedRows((prev) =>
                        prev.map((r) => (r.duplicateWith ? { ...r, selected: false } : r))
                      );
                    }
                  }}
                  className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                />
                <span>Décocher automatiquement les doublons (numéros de téléphone déjà existants)</span>
              </label>

              {duplicateCount > 0 && (
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold bg-amber-100/70 px-2 py-0.5 rounded-md text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {duplicateCount} doublon(s) détecté(s)
                </span>
              )}
            </div>
          </div>

          {/* Preview Section */}
          {totalCount > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-slate-600" />
                    <span>Aperçu des contacts détectés</span>
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-800">
                    {totalCount} ligne(s)
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                    {selectedCount} sélectionné(s)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Filtrer l'aperçu..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white w-44 outline-none focus:border-amber-500"
                  />
                  <button
                    onClick={handleToggleAll}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 text-slate-700"
                  >
                    {parsedRows.every((r) => r.selected) ? 'Tout désélectionner' : 'Tout sélectionner'}
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 sticky top-0 z-10">
                      <tr>
                        <th className="p-2.5 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={parsedRows.length > 0 && parsedRows.every((r) => r.selected)}
                            onChange={handleToggleAll}
                            className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                          />
                        </th>
                        <th className="p-2.5">Nom & Prénom</th>
                        <th className="p-2.5">Téléphone</th>
                        <th className="p-2.5">Email</th>
                        <th className="p-2.5">Département</th>
                        <th className="p-2.5">Cellule</th>
                        <th className="p-2.5">Statut</th>
                        <th className="p-2.5 w-10 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRows.map((row) => (
                        <tr
                          key={row.tempId}
                          className={`transition-colors ${
                            row.selected ? 'bg-white hover:bg-slate-50' : 'bg-slate-50/70 text-slate-400'
                          } ${row.duplicateWith ? 'bg-amber-50/40' : ''}`}
                        >
                          <td className="p-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={row.selected}
                              onChange={() => handleToggleRow(row.tempId)}
                              className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                            />
                          </td>
                          <td className="p-2.5">
                            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                              <span>{row.lastName} {row.firstName}</span>
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 font-mono text-slate-500">
                                {row.gender}
                              </span>
                            </div>
                            {row.profession && (
                              <p className="text-[10px] text-amber-800 font-medium">
                                {row.profession}
                              </p>
                            )}
                            {row.duplicateWith && (
                              <p className="text-[10px] text-amber-700 font-medium flex items-center gap-1 mt-0.5">
                                <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                                <span>Doublon : {row.duplicateWith.firstName} {row.duplicateWith.lastName} ({row.duplicateWith.matricule})</span>
                              </p>
                            )}
                            {row.hasErrors && (
                              <p className="text-[10px] text-rose-600 font-medium mt-0.5">
                                {row.errorReason}
                              </p>
                            )}
                          </td>
                          <td className="p-2.5 font-mono text-[11px] text-slate-700">
                            {row.phone || <span className="text-slate-400 italic">Non renseigné</span>}
                          </td>
                          <td className="p-2.5 text-slate-600 truncate max-w-[140px]">
                            {row.email || '-'}
                          </td>
                          <td className="p-2.5 text-slate-700 truncate max-w-[130px]">
                            {row.department}
                          </td>
                          <td className="p-2.5 text-slate-600 truncate max-w-[130px]">
                            {row.cellGroup}
                          </td>
                          <td className="p-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                row.status === 'actif'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : row.status === 'nouveau'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="p-2.5 text-center">
                            <button
                              onClick={() => handleDeleteRow(row.tempId)}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Retirer de l'import"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-600">
                Aucun contact à afficher pour l'instant
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Importez un fichier CSV ou collez du texte dans l'onglet ci-dessus pour prévisualiser la liste.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between flex-wrap gap-3">
          <div className="text-xs text-slate-600">
            {selectedCount > 0 ? (
              <span className="font-semibold text-slate-800">
                {selectedCount} membre(s) sélectionné(s) sur {totalCount}
              </span>
            ) : (
              <span>Sélectionnez au moins un contact à insérer</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shadow-2xs"
            >
              Annuler
            </button>

            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={selectedCount === 0}
              className={`px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-sm ${
                selectedCount > 0
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer shadow-amber-500/20'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>
                {selectedCount > 0
                  ? `Importer ${selectedCount} contact(s) MIDF`
                  : 'Importer les contacts'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
