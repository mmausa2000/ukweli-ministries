// Curated organization rules for the public gallery.
//
// The uploaded WebP files no longer contain EXIF capture dates. These rules use
// the storage folder, original camera filename/sequence, existing captions, and
// a visual review of representative images. Uncertain dates stay conservative.

const EXACT_DUPLICATE_EXTRA_FILES = new Set([
  'IMG_4504', 'IMG_4506',
  'IMG_4635', 'IMG_4636', 'IMG_4637', 'IMG_4638',
  'IMG_4639', 'IMG_4640', 'IMG_4641', 'IMG_4642',
  'IMG_4644', 'IMG_4645', 'IMG_4646', 'IMG_4647',
  'IMG_7393',
  'IMG_7396', 'IMG_7397', 'IMG_7398', 'IMG_7399',
  'IMG_7402', 'IMG_7403', 'IMG_7404',
  'IMG_7407', 'IMG_7408', 'IMG_7409', 'IMG_7410', 'IMG_7411', 'IMG_7412',
]);

// Visual review: this continuous sequence is the recognition/certificate
// presentation. Some of its first frames arrived with a generic category, so
// the stored category alone splits one ceremony into two public groups.
function isJuly19AwardFrame(stem) {
  const match = /^IMG_(\d+)$/.exec(stem);
  const frame = match ? Number(match[1]) : 0;
  return frame >= 4902 && frame <= 5058;
}

// Visual review: these frames show the baptism taking place in the water.
// The surrounding convention-extra frames show the gathering afterward.
const JULY19_BAPTISM_EXTRA_FILES = new Set([
  'IMG_5172',
  'IMG_5190', 'IMG_5191', 'IMG_5192', 'IMG_5193', 'IMG_5194',
  'IMG_5195', 'IMG_5196', 'IMG_5197', 'IMG_5198',
]);

const AFRICA_MISSION_PATTERN = /\b(?:africa|tanzania|kenya|d\.?r\.?\s+congo|drc|rwanda|burundi|uganda|zambia|malawi|mozambique)\b/i;

// Mission work is an additional dimension, not always the photo's primary
// activity. A baptism or worship gathering during an Africa trip should stay
// filed as Baptism/Worship while also appearing in Missions.
export function galleryTags(row) {
  const tags = [];
  const category = String((row && row.cat) || '');
  const context = `${(row && row.label) || ''} ${(row && row.cap) || ''} ${(row && (row.url || row.img)) || ''}`;
  if (/^missions$/i.test(category)) tags.push('Missions');
  if (AFRICA_MISSION_PATTERN.test(context)) {
    if (!tags.includes('Missions')) tags.push('Missions');
    tags.push('Africa Missions');
  }
  return tags;
}

function cleanPath(url) {
  try { return decodeURIComponent(new URL(String(url || '')).pathname); } catch {}
  const path = String(url || '').split('?')[0].split('#')[0];
  try { return decodeURIComponent(path); } catch { return path; }
}

export function galleryLocation(url) {
  const path = cleanPath(url);
  const pieces = path.split('/').filter(Boolean);
  const filename = pieces.pop() || '';
  const stem = filename.replace(/\.[^.]+$/, '').toUpperCase();
  return {
    folder: (pieces.pop() || '').toLowerCase(),
    filename,
    stem,
  };
}

export function isDuplicateConventionExtra(row) {
  const { folder, stem } = galleryLocation(row && (row.url || row.img));
  return folder === 'convention-extra' && EXACT_DUPLICATE_EXTRA_FILES.has(stem);
}

function baptismMention(row) {
  return /\bbapti(?:sm|smal|zing|zed|sing|sed)\b/i.test(`${row.label || ''} ${row.cap || ''}`);
}

export function organizeGalleryRow(row) {
  const organized = { ...row };
  const { folder, stem } = galleryLocation(row && (row.url || row.img));
  const rawCategory = String(row.cat || '');

  // Three older pictures were filed as Missions/Community even though their own
  // titles identify them as baptism pictures.
  if (!folder.match(/^(baptism-2026|convention-2026|convention-day23|convention-extra|service-2026)$/)
      && baptismMention(row)) {
    organized.cat = 'Baptism';
    return organized;
  }

  if (folder === 'convention-2026') {
    organized.cat = 'After Baptism';
    organized.label = 'Holy Convention 2026 — July 18';
    return organized;
  }

  if (folder === 'service-2026') {
    organized.cat = 'After Service';
    organized.label = 'Holy Convention 2026 — July 19';
    return organized;
  }

  if (folder === 'convention-day23') {
    if (isJuly19AwardFrame(stem) || /awards/i.test(rawCategory)) {
      organized.cat = 'Awards';
      organized.label = 'Holy Convention 2026 — July 19';
    } else if (/^baptism$/i.test(rawCategory)) {
      organized.cat = 'Baptism';
      organized.label = 'Holy Convention 2026 — July 18';
    } else {
      organized.cat = 'After Baptism';
      organized.label = 'Holy Convention 2026 — July 19';
    }
    return organized;
  }

  if (folder === 'convention-extra') {
    if (JULY19_BAPTISM_EXTRA_FILES.has(stem)) {
      organized.cat = 'Baptism';
      organized.label = 'Holy Convention 2026 — July 19';
    } else if (/^baptism$/i.test(rawCategory)) {
      organized.cat = 'Baptism';
      organized.label = 'Holy Convention 2026 — July 18';
    } else {
      organized.cat = 'After Baptism';
      organized.label = 'Holy Convention 2026 — July 19';
    }
    return organized;
  }

  if (folder === 'baptism-2026') {
    if (stem === 'IMG_7412' || /after/i.test(rawCategory)) {
      organized.cat = 'After Baptism';
      organized.label = /^Holy Convention 2026\s*—\s*July 19$/i.test(row.label || '')
        ? 'Holy Convention 2026 — July 19'
        : 'Holy Convention 2026 — July 18';
    } else {
      organized.cat = 'Baptism';
      organized.label = 'Holy Convention 2026 — July 18';
    }
    return organized;
  }

  if (/after the baptism/i.test(rawCategory)) organized.cat = 'After Baptism';
  if (/day 2\s*—\s*after service|church service/i.test(rawCategory)) organized.cat = 'After Service';
  return organized;
}
