import type { GenderRole } from '@/types';

export interface SubCat {
  id: string;
  label: string;
  onlyRole?: GenderRole;
}

export interface MacroCat {
  id: string;
  label: string;
  sub: SubCat[];
}

export interface Preset {
  label: string;
  prompt: string;
}

export const MACRO_CATEGORIES: MacroCat[] = [
  {
    // Free-form macro: no subcategories. The whole prompt is the user's own
    // free text, letting them combine anything at once (hair + tattoos +
    // outfit…). Selecting it shows the text field directly.
    id: 'all',
    label: 'All',
    sub: [],
  },
  {
    id: 'hair_face',
    label: 'Hair & Face',
    sub: [
      { id: 'hair', label: 'Hair' },
      { id: 'brows', label: 'Brows' },
      { id: 'beard', label: 'Beard', onlyRole: 'monsieur' },
      { id: 'hair_face_mix', label: 'Mix' },
    ],
  },
  {
    id: 'makeup_skin',
    label: 'Makeup & Skin',
    sub: [
      { id: 'makeup', label: 'Makeup' },
      { id: 'eyes', label: 'Eyes' },
      { id: 'freckles_blush', label: 'Freckles / Blush' },
      { id: 'makeup_skin_mix', label: 'Mix' },
    ],
  },
  {
    id: 'style_outfit',
    label: 'Style & Outfit',
    sub: [
      { id: 'clothing', label: 'Clothing' },
      { id: 'eyewear', label: 'Eyewear' },
      { id: 'accessories', label: 'Accessories' },
      { id: 'style_outfit_mix', label: 'Mix' },
    ],
  },
  {
    id: 'body_art',
    label: 'Body Art',
    sub: [
      { id: 'tattoos', label: 'Tattoos' },
      { id: 'piercings', label: 'Piercings' },
      { id: 'nails', label: 'Nails' },
      { id: 'body_art_mix', label: 'Mix' },
    ],
  },
];

/** True for a per-macro "Mix" subcategory (free text, focused on that macro). */
export function isMacroMixSub(subId: string | null | undefined): boolean {
  return !!subId && subId.endsWith('_mix');
}

export const PRESETS_BY_SUB: Record<string, Preset[]> = {
  // Global "All" macro: total-look presets combining several areas at once.
  all: [
    { label: 'Full Glow Up', prompt: 'Give the person a complete polished glow up: refresh the hairstyle with healthy shine and soft movement, add a fresh dewy natural makeup look, clean groomed brows and a luminous even complexion. Preserve identity, face shape and body exactly. Editorial photorealistic quality, soft flattering lighting.' },
    { label: 'Date Night', prompt: 'Restyle the person for an elegant date-night look: soft glamorous makeup with a defined eye and glossy lips, styled voluminous hair, a refined chic outfit and delicate jewelry. Preserve identity, face and body exactly. Warm cinematic lighting, luxury editorial photography.' },
    { label: 'Red Carpet', prompt: 'Transform the person into a red-carpet ready total look: sleek styled hair, high-fashion editorial makeup, a glamorous designer outfit and statement accessories. Preserve identity, face and body exactly. Dramatic premium lighting, magazine-cover photorealistic finish.' },
    { label: 'Clean Minimal', prompt: 'Give the person a clean minimal aesthetic: effortless natural hair, bare-skin no-makeup glow, neat brows and a simple tailored neutral-tone outfit with subtle jewelry. Preserve identity, face and body exactly. Soft daylight, refined photorealistic detail.' },
    { label: 'Streetwear Edge', prompt: 'Restyle the person with a bold streetwear identity: modern textured hair, subtle defined makeup, an oversized contemporary streetwear outfit with layered accessories. Preserve identity, face and body exactly. Urban editorial lighting, photorealistic fabric and detail.' },
  ],
  // Per-macro "Mix" subcategories: combine multiple changes within one macro.
  hair_face_mix: [
    { label: 'Full Refresh', prompt: 'Refresh the whole hair-and-face area together: restyle the hair with healthy shine and soft movement, refine and lightly groom the eyebrows into a clean balanced shape. Preserve identity and face structure exactly. Photorealistic hair-by-hair detail, natural editorial finish.' },
    { label: 'Groomed & Defined', prompt: 'Combine a sharp groomed hairstyle with well-defined sculpted brows and, if facial hair is present, a neatly trimmed clean-lined beard. Preserve identity and face shape exactly. Modern barbershop precision, photorealistic grooming detail.' },
    { label: 'Soft Natural', prompt: 'Give a soft natural hair-and-face refresh: effortless healthy hair with gentle movement and lightly brushed natural brows. Preserve identity and face exactly. Neutral studio lighting, photorealistic skin and hair texture.' },
    { label: 'Bold Restyle', prompt: 'Apply a bold combined restyle of the hair and brows: a striking modern haircut paired with strong defined brows for a high-impact editorial look. Preserve identity and face shape exactly. Glossy finish, photorealistic detail.' },
    { label: 'Editorial Look', prompt: 'Create a cohesive editorial hair-and-face look: sleek styled hair, polished laminated brows and flawless groomed features. Preserve identity exactly. High-fashion lighting, photorealistic precision.' },
  ],
  makeup_skin_mix: [
    { label: 'Glam Combo', prompt: 'Apply a full glam makeup-and-skin combo: a defined smoky or winged eye, glossy lips, sculpted contour and a luminous flawless base with healthy glow. Preserve identity and facial features exactly. Editorial photorealistic finish.' },
    { label: 'Fresh & Dewy', prompt: 'Create a fresh dewy makeup-and-skin look: luminous glass-skin base, soft flushed cheeks, subtle defined eyes and glossy nude lips. Preserve identity and facial features exactly. Youthful radiant photorealistic glow.' },
    { label: 'Sun-Kissed', prompt: 'Give a warm sun-kissed combo: bronzed glowing complexion, scattered natural freckles, soft bronze eye makeup and a healthy radiant blush. Preserve identity and facial features exactly. Golden editorial lighting, photorealistic skin detail.' },
    { label: 'Editorial Skin', prompt: 'Apply an editorial makeup-and-skin look: porcelain even base, graphic defined eyes, sculpted cheekbones and a refined lip. Preserve identity and facial features exactly. Magazine-cover photorealistic precision.' },
    { label: 'Natural Polish', prompt: 'Create a natural polished combo: even glowing skin, subtle enhanced lashes, soft blush and a my-lips-but-better tint. Preserve identity and facial features exactly. Soft daylight, photorealistic clean finish.' },
  ],
  style_outfit_mix: [
    { label: 'Total Outfit', prompt: 'Style a complete cohesive outfit: a chic well-tailored ensemble paired with matching eyewear and curated accessories for a head-to-toe look. Preserve identity, face and body exactly. Editorial fashion photography, photorealistic fabric and material detail.' },
    { label: 'Smart Casual', prompt: 'Create a smart-casual combination: clean tailored separates, refined eyewear and minimal jewelry for an effortless put-together look. Preserve identity, face and body exactly. Soft natural lighting, photorealistic styling.' },
    { label: 'Evening Glam', prompt: 'Combine an elegant evening outfit with statement accessories and refined eyewear for a glamorous coordinated look. Preserve identity, face and body exactly. Cinematic editorial lighting, luxury photorealistic finish.' },
    { label: 'Street Layered', prompt: 'Style a layered streetwear combination: oversized contemporary garments, bold eyewear and stacked accessories. Preserve identity, face and body exactly. Urban editorial vibe, photorealistic detail.' },
    { label: 'Minimal Chic', prompt: 'Create a minimal chic full look: neutral-tone tailored outfit, sleek eyewear and delicate understated accessories. Preserve identity, face and body exactly. Clean daylight, photorealistic refined detail.' },
  ],
  body_art_mix: [
    { label: 'Full Set', prompt: 'Combine coordinated body art: a tasteful fine-line tattoo, a subtle delicate piercing and a polished elegant manicure for a cohesive curated look. Preserve identity, face, body and clothing exactly. Photorealistic ink, metal and nail detail.' },
    { label: 'Edgy Mix', prompt: 'Apply an edgy combined body-art look: a bold geometric tattoo, a modern septum or helix piercing and dark statement nails. Preserve identity, body and clothing exactly. Photorealistic skin, metal and polish detail.' },
    { label: 'Delicate Combo', prompt: 'Create a delicate body-art combination: a minimalist symbolic tattoo, tiny gold piercings and a soft nude almond manicure. Preserve identity, body and clothing exactly. Subtle elegant photorealistic detail.' },
    { label: 'Bold Statement', prompt: 'Combine a striking floral half-sleeve tattoo, a polished piercing and long glossy statement nails for a confident look. Preserve identity, body and clothing exactly. Photorealistic high detail on ink, metal and nails.' },
    { label: 'Clean Reset', prompt: 'Reset the body-art area for a clean minimal look: remove visible tattoos and piercings, restore natural smooth skin and add a neat short natural manicure. Preserve identity, body and clothing exactly. Photorealistic healed-skin detail.' },
  ],
  hair: [
    { label: 'Natural', prompt: 'Restyle the hair to look soft and naturally healthy, preserving the original hair color and the subject\'s face shape exactly. Add gentle shine, effortless movement, and clean strand definition. Editorial portrait quality, neutral studio lighting, photorealistic detail in the hair texture.' },
    { label: 'Bob Cut', prompt: 'Transform the hairstyle into a chin-length blunt bob with sharp, sleek straight ends and a modern angular silhouette that perfectly frames the face. Keep the natural hair color and the face untouched. Glossy finish, smooth ends, no flyaways, professional salon look, photorealistic high detail.' },
    { label: 'Curtain Bangs', prompt: 'Add soft face-framing curtain bangs parted down the middle, blending seamlessly into longer layers around the face. Keep the original hair color and length elsewhere. Light, airy, modern aesthetic with natural movement and no harsh edges, photorealistic hair detail.' },
    { label: 'Bleached Blonde', prompt: 'Recolor the hair into an icy platinum blonde with cool ash undertones, evenly bleached from root to tip with a high-gloss finish. Preserve the original hairstyle and face exactly. Glassy reflective shine, no orange or yellow tones, ultra-realistic editorial look.' },
    { label: 'Curly & Volume', prompt: 'Restyle the hair into voluminous bouncy curls with well-defined ringlets, natural body and lift at the roots, zero frizz. Maintain the original color and face. Soft studio lighting, photorealistic individual curl detail, healthy hydrated shine.' },
  ],
  brows: [
    { label: 'Natural', prompt: 'Refine the eyebrows to look softly natural with healthy hair density, lightly brushed upward, matching the natural balance of the face. Preserve all other facial features exactly. Subtle clean grooming, no harsh lines, ultra-realistic hair-by-hair detail.' },
    { label: 'Defined Arch', prompt: 'Reshape the eyebrows into sculpted high-arched brows with clean tapered tails and crisp, well-defined edges. Keep the face and skin tone untouched. Polished professional grooming, sharp peak, smooth gradient from soft front to defined tail.' },
    { label: 'Bold & Thick', prompt: 'Transform the eyebrows into full, thick brows with strong hair density and a bold straight shape, slightly feathered and fluffy at the front. Preserve the natural face. Realistic hair-by-hair detail, modern editorial look, deep natural brow color matched to hair.' },
    { label: 'Microbladed', prompt: 'Apply realistic microbladed eyebrows with fine hair-stroke detail, soft and slightly diffused at the front, crisper toward the tail. Preserve the face exactly. Natural pigment matching the hair, perfectly symmetric shape, photorealistic skin healing.' },
    { label: 'Laminated', prompt: 'Style the eyebrows into glossy laminated brows brushed straight up with a fluffy fanned-out shape and shiny finish. Maintain the original face. Modern beauty editorial look, soft sheen on each hair, full-bodied dimensional brows.' },
  ],
  beard: [
    { label: 'Clean Shave', prompt: 'Remove all facial hair for a perfectly clean-shaven face. Smooth skin texture with natural healthy tone, no stubble, no shadow, no irritation. Preserve facial features and jawline shape exactly. Photorealistic skin detail with subtle pores.' },
    { label: 'Stubble', prompt: 'Add short even five-o-clock stubble with a sharp clean neckline and defined cheek line, masculine and well-groomed. Preserve the face structure exactly. Realistic dense stubble texture, matched to natural hair color, subtle shadow effect.' },
    { label: 'Full Beard', prompt: 'Grow a full thick beard, evenly distributed and neatly trimmed along the jawline with a defined cheek line and crisp neckline. Preserve the face exactly. Healthy beard hair with natural shine, dense coverage, matched to the natural hair color, photorealistic grooming.' },
    { label: 'Goatee', prompt: 'Style a classic goatee with mustache, sharp clean edges around the mouth and chin, completely clean-shaven cheeks. Preserve the face exactly. Modern barbershop precision, natural hair color, clean defined geometry.' },
    { label: 'Designer Fade', prompt: 'Apply a designer faded beard blending smoothly from sideburns down to the chin, with a sharp lineup along the cheek and a tapered, defined neckline. Modern barbershop finish, natural color, photorealistic gradient fade.' },
  ],
  makeup: [
    { label: 'No Makeup', prompt: 'Remove all makeup for a bare-skin no-makeup look with a naturally healthy glow, even skin tone and soft luminosity. Preserve facial features exactly. Realistic pores, subtle natural blush on cheeks, no contouring, no foundation cake.' },
    { label: 'Smoky Eye', prompt: 'Apply a sultry smoky eye in deep neutral brown and bronze tones, blended seamlessly around the lash line and into the crease. Pair with nude matte lips and clean luminous skin. Preserve facial features exactly. Editorial precision, soft diffused gradient, defined lashes.' },
    { label: 'Bold Red Lip', prompt: 'Apply a classic matte red lipstick in a true bold red, with sharp contoured edges and a perfectly defined cupid\'s bow. Pair with clean even skin and subtle natural eye makeup. Preserve facial features exactly. High-fashion editorial finish, luxurious red pigment.' },
    { label: 'Editorial Glass', prompt: 'Apply a high-fashion glass-skin editorial makeup with a luminous reflective highlight on cheekbones, glossy translucent eyelids, dewy radiant base and glossy nude lips. Preserve facial features exactly. Wet-look finish, magazine-cover precision.' },
    { label: 'Glow & Dewy', prompt: 'Apply a fresh dewy makeup look with luminous highlight gracing the high points of cheekbones, brow bone and nose bridge, a soft pinkish flush on the cheeks and glossy nude lips. Preserve facial features exactly. Healthy radiant skin, no matte powder, youthful glow.' },
  ],
  eyes: [
    { label: 'Natural Lash', prompt: 'Enhance the lashes with a single coat of natural mascara, lightly lifted and separated, no extensions. Soft eye definition that preserves the natural eye shape. Realistic individual lash detail, no clumping, no thickening, clean and effortless.' },
    { label: 'Cat Eye', prompt: 'Apply sharp winged black liquid eyeliner forming a precise cat eye flick, with a clean neutral matte lid and well-defined natural lashes. Preserve the eye shape exactly. Editorial precision, glossy liquid finish on the liner, photorealistic detail.' },
    { label: 'Graphic Liner', prompt: 'Apply a bold graphic eyeliner with a geometric cut-crease shape, sharp angular lines extending from the lash line. Editorial avant-garde finish, glossy black pigment, preserved natural eye shape, clean precision.' },
    { label: 'Colored Lens', prompt: 'Apply subtle colored contact lenses to shift the iris into a soft cool blue-grey or hazel-green tone while preserving the natural depth, light reflection and pupil. Realistic lens edge, no fake plastic look, preserve all other facial features.' },
    { label: 'Lash Extensions', prompt: 'Apply voluminous wispy lash extensions with curled fanned-out clusters, dramatic length but still natural-looking, no clumping or glue residue. Preserve the eye shape and other facial features exactly. Photorealistic detail on every fan.' },
  ],
  freckles_blush: [
    { label: 'Sun Freckles', prompt: 'Add light natural sun-kissed freckles scattered organically across the bridge of the nose and the upper cheeks, varying in size and intensity. Soft summer warmth on the skin tone, healthy glow. Preserve all other facial features. Photorealistic skin detail.' },
    { label: 'Blush Flush', prompt: 'Apply a rosy cream blush draped high on the cheeks for a fresh flushed look with a dewy youthful finish. Subtle gradient blending into the temples, healthy pinkish glow. Preserve the rest of the face exactly. Realistic blush diffusion on natural skin.' },
    { label: 'Contour Glow', prompt: 'Apply soft sculpted contour under the cheekbones with a luminous highlight on top of the cheekbones and brow bones. Snatched glowing complexion with a defined dimensional face. Preserve facial features. Editorial precision, soft seamless blending.' },
    { label: 'Bronzed', prompt: 'Transform the skin into a sunkissed bronzed complexion with warm tan tones, glossy highlight on the high points of the face and a golden healthy glow throughout. Preserve facial features exactly. Realistic skin texture, dewy luxurious finish.' },
    { label: 'Porcelain', prompt: 'Refine the skin into a smooth porcelain finish with an even cool-toned base, soft matte texture and minimized redness. Preserve facial features exactly. Photorealistic flawless skin, subtle pores, healthy clean look without flat over-airbrushing.' },
  ],
  clothing: [
    { label: 'Casual Chic', prompt: 'Restyle the outfit into a modern casual chic look: a clean white button-down shirt tucked into tailored neutral beige or cream trousers, minimal elegant accessories. Preserve the person\'s face and body exactly. Editorial fashion photography, soft natural lighting.' },
    { label: 'Power Suit', prompt: 'Dress the subject in a sharp tailored power suit in deep navy or charcoal, with structured shoulders, crisp lapels and a confident silhouette. Pair with a fitted shirt underneath. Preserve face and body exactly. High-end fashion editorial, professional studio lighting.' },
    { label: 'Streetwear', prompt: 'Restyle the outfit into a contemporary urban streetwear look: oversized graphic hoodie, cargo pants with utility pockets and layered accessories like a cap or chain. Modern hype-fashion vibe, preserved face and body, realistic fabric texture.' },
    { label: 'Boho', prompt: 'Dress the subject in a flowy bohemian outfit with earthy warm tones, textured fabrics like linen or crochet, subtle embroidery details and natural layered styling with a long flowing silhouette. Preserve face and body exactly. Soft golden hour lighting.' },
    { label: 'Evening Glam', prompt: 'Dress the subject in a glamorous evening outfit: a sleek satin gown in a rich jewel tone with elegant draping and refined fine jewelry. Red-carpet ready finish. Preserve face and body exactly. Cinematic editorial lighting, luxury fashion photography.' },
  ],
  eyewear: [
    { label: 'Classic Wayfarer', prompt: 'Add classic black wayfarer sunglasses sitting naturally on the face with balanced proportions and realistic shadow. Glossy black frame, dark UV lenses. Preserve facial features and hairstyle exactly. Fashion catalog quality, photorealistic detail.' },
    { label: 'Oversized', prompt: 'Add trendy oversized sunglasses with bold, large frames covering the upper portion of the face area, fashionable modern shape. Glossy frame and subtle tinted lenses. Preserve facial features and hairstyle exactly. Editorial high-fashion style.' },
    { label: 'Cat Eye Frames', prompt: 'Add feminine cat-eye glasses frames with upswept outer corners, slim arms and a polished retro-modern aesthetic. Clear or lightly tinted lenses. Preserve facial features exactly. Realistic frame placement, natural lighting on the lenses.' },
    { label: 'Round Retro', prompt: 'Add vintage round metal-frame glasses with thin rims and clear lenses, intellectual retro look. Realistic placement on the bridge of the nose, balanced proportions. Preserve facial features and hairstyle exactly. Soft natural lighting reflections on the lenses.' },
    { label: 'No Glasses', prompt: 'Remove any eyewear from the face and fully restore the natural eye area with clean, unobstructed gaze. Reconstruct any details previously hidden by frames. Preserve facial features, lighting and skin texture exactly.' },
  ],
  accessories: [
    { label: 'Gold Jewelry', prompt: 'Add layered delicate gold jewelry: a stack of thin gold necklaces of varying lengths, small hoop earrings and a few stacked rings on the fingers. Warm luxurious finish, realistic metallic reflections. Preserve face, outfit and hairstyle exactly.' },
    { label: 'Minimal Studs', prompt: 'Add tiny minimal gold or silver stud earrings, no other jewelry. Clean understated styling with realistic metallic reflection. Preserve face, outfit and hairstyle exactly. Subtle elegant detail.' },
    { label: 'Statement Necklace', prompt: 'Add a bold statement necklace as the focal point of the look, with a sculptural modern design in gold or mixed metals. Pair with a clean simple neckline. Preserve face and hairstyle exactly. Editorial fashion finish.' },
    { label: 'Hoop Earrings', prompt: 'Add medium-sized polished gold hoop earrings with a smooth glossy shine, no additional jewelry, balanced framing of the face. Preserve face, outfit and hairstyle exactly. Realistic metallic reflection and weight.' },
    { label: 'No Accessories', prompt: 'Remove all visible accessories and jewelry from the subject (earrings, necklaces, rings, bracelets) for a completely clean minimal look. Preserve face, outfit and hairstyle exactly. Reconstruct any skin or fabric details previously hidden.' },
  ],
  tattoos: [
    { label: 'Fine Line', prompt: 'Add a delicate fine-line tattoo on the forearm with thin black ink and minimalist linework, depicting a small botanical or symbolic motif. Realistic skin texture with natural ink integration. Preserve the rest of the body and clothing exactly.' },
    { label: 'Minimalist', prompt: 'Add a small minimalist symbolic tattoo on the inner wrist or collarbone area, a single thin black line forming a subtle symbol like a star, heart or word. Discreet realistic placement, healed natural look. Preserve everything else exactly.' },
    { label: 'Geometric', prompt: 'Add a bold geometric tattoo with sharp angular shapes, clean black ink and precise linework, placed on the forearm or upper arm. Modern minimalist tattoo style, realistic skin and ink integration. Preserve the rest of the image exactly.' },
    { label: 'Floral Sleeve', prompt: 'Add a detailed black-and-grey floral half-sleeve tattoo covering the upper arm and shoulder, with botanical illustrations like roses, peonies and leaves, soft shading and fine detail. Photorealistic ink on natural skin. Preserve face and clothing exactly.' },
    { label: 'No Tattoos', prompt: 'Remove any visible tattoos from the skin and fully restore a clean natural skin texture and tone in those areas. Preserve face, body shape and clothing exactly. Photorealistic skin detail with subtle pores.' },
  ],
  piercings: [
    { label: 'Nose Stud', prompt: 'Add a tiny gold nose stud on one nostril, with subtle realistic placement and clean healed skin around it. Photorealistic metallic reflection, no irritation. Preserve facial features and skin tone exactly.' },
    { label: 'Septum Ring', prompt: 'Add a small polished silver septum ring centered in the nose, with a modern edgy detail and realistic placement. Preserve facial features and skin tone exactly. Photorealistic metallic shine, clean healed appearance.' },
    { label: 'Helix Ear', prompt: 'Add a small helix ear piercing with a delicate gold or silver hoop on the upper cartilage of the ear. Realistic placement, healed skin, fine metallic detail. Preserve facial features and hairstyle exactly.' },
    { label: 'Double Lobe', prompt: 'Add two small stacked stud earrings on each lobe, in matching gold or silver, balanced and minimal placement. Realistic metallic reflection, healed natural look. Preserve facial features and hairstyle exactly.' },
    { label: 'No Piercings', prompt: 'Remove all visible piercings and the jewelry attached, fully restoring smooth natural skin where they were placed. Preserve facial features and skin texture exactly. Photorealistic healed-look skin.' },
  ],
  nails: [
    { label: 'Nude Almond', prompt: 'Restyle the nails into a nude pink almond-shaped manicure with a glossy clear-coat finish, medium length, perfectly even tips. Clean natural elegance, healthy cuticles. Preserve hands and skin tone exactly. Photorealistic nail detail.' },
    { label: 'French Tips', prompt: 'Apply a classic French manicure with crisp white tips on a soft sheer pink base, oval-shaped nails of medium length, refined polished finish. Healthy cuticles. Preserve hands and skin tone exactly. Photorealistic nail detail.' },
    { label: 'Bold Coffin', prompt: 'Restyle the nails into long coffin-shaped acrylics in a bold solid color (deep red, black or vibrant pink) with a high-gloss finish. Strong statement look. Preserve hands and skin tone exactly. Photorealistic nail surface.' },
    { label: 'Chrome', prompt: 'Apply a mirror chrome metallic manicure with a reflective silver finish, medium almond shape. Photorealistic metallic reflection on each nail, healthy cuticles. Preserve hands and skin tone exactly.' },
    { label: 'Natural Short', prompt: 'Restyle the nails into short natural nails with a clear top coat, neat rounded shape and clean healthy cuticles. Preserve hands and skin tone exactly. Photorealistic natural detail, no polish color.' },
  ],
};

export function getVisibleSubs(macroId: string, role: GenderRole): SubCat[] {
  const macro = MACRO_CATEGORIES.find((m) => m.id === macroId);
  if (!macro) return [];
  return macro.sub.filter((s) => !s.onlyRole || s.onlyRole === role);
}

/** True for the free-form "Mix / All" macro (no subcategories, full free text). */
export function isFreeFormMacro(macroId: string | null | undefined): boolean {
  if (!macroId) return false;
  const macro = MACRO_CATEGORIES.find((m) => m.id === macroId);
  return !!macro && macro.sub.length === 0;
}

/**
 * A short, human-readable hint describing what the free-text prompt should
 * focus on, given the selected macro + subcategory. Used both as the input
 * placeholder and as guidance for Gemini prompt optimization, so a free-form
 * prompt stays on-topic for the selected category.
 */
const SUB_FOCUS: Record<string, string> = {
  hair: 'hairstyle, cut, color, length or texture',
  brows: 'eyebrow shape, thickness or grooming',
  beard: 'beard, stubble or facial-hair style',
  makeup: 'makeup look (eyes, lips, base, contour)',
  eyes: 'eye makeup, lashes, liner or lens color',
  freckles_blush: 'freckles, blush, contour or skin finish',
  clothing: 'outfit, garments and overall styling',
  eyewear: 'glasses or sunglasses style',
  accessories: 'jewelry and accessories',
  tattoos: 'tattoo design, placement and style',
  piercings: 'piercing type and placement',
  nails: 'nail shape, length and polish',
};

const MACRO_FOCUS: Record<string, string> = {
  hair_face: 'hair, brows or facial hair',
  makeup_skin: 'makeup and skin',
  style_outfit: 'outfit, eyewear and accessories',
  body_art: 'tattoos, piercings or nails',
};

export function getCategoryFocus(
  macroId: string | null | undefined,
  subId: string | null | undefined,
): string {
  if (subId && SUB_FOCUS[subId]) return SUB_FOCUS[subId];
  if (macroId && MACRO_FOCUS[macroId]) return MACRO_FOCUS[macroId];
  // Free-form "Mix / All": anything goes.
  return 'any combination of hair, makeup, outfit, accessories, tattoos and more';
}

/** Placeholder text for the free-text input, focused on the current selection. */
export function getInputPlaceholder(
  macroId: string | null | undefined,
  subId: string | null | undefined,
): string {
  if (isFreeFormMacro(macroId)) {
    return 'Describe everything you want to change…';
  }
  if (isMacroMixSub(subId)) {
    // Per-macro Mix: combine multiple things within this category.
    return `Combine any ${getCategoryFocus(macroId, null)} you want…`;
  }
  return `Describe the ${getCategoryFocus(macroId, subId)} you want…`;
}
