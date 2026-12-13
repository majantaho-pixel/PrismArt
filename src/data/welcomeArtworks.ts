import welcomeCuteFriendsImg from '@/src/assets/images/welcome_cute_friends_1797168809565.jpg';
import welcomeCrystalHorseImg from '@/src/assets/images/welcome_crystal_horse_1797168809208.jpg';
import welcomeFantasyCastleImg from '@/src/assets/images/welcome_fantasy_castle_1797168809735.jpg';
import welcomeFashionDollImg from '@/src/assets/images/welcome_fashion_doll_1797168808441.jpg';
import welcomeMagicFairyImg from '@/src/assets/images/welcome_magic_fairy_1797168807592.jpg';
import type { CgiSceneSpec } from './scenes3dCatalog';
import { getCachedThumb, setCachedThumb } from '@/src/db/storage';
import * as THREE from 'three';
import { addStudioLights, createSkyDome, disposeSceneResources } from './threeMaterialsAndHelpers';
import {
  buildAnimalScene,
  buildBirdScene,
  buildCastleScene,
  buildPrincessScene,
} from './threeSceneBuilders';
import { buildCartoon3dScene } from './threeSceneBuildersCartoon3d';
import { buildRoyalFantasyScene } from './threeSceneBuildersRoyal';
import { buildStorybookScene } from './threeSceneBuildersStorybook';

export interface WelcomeArtworkItem {
  id: string;
  title: string;
  titleUr: string;
  messageEn: string;
  messageUr: string;
  accent: string;
  kind: 'image' | 'cgi3d';
  imageUrl?: string;
  spec?: CgiSceneSpec;
}

export const WELCOME_MESSAGES = [
  { en: 'Every Color Tells a Story!', ur: 'ہر رنگ ایک خوبصورت کہانی سناتا ہے!' },
  { en: 'Let Your Imagination Shine!', ur: 'اپنے تخیل کو روشن ہونے دیں!' },
  { en: 'Create Your Own Magic!', ur: 'اپنا جادو خود تخلیق کریں!' },
  { en: 'Today Is Your Canvas!', ur: 'آج کا دن آپ کا کینوس ہے!' },
  { en: 'Dream It. Color It. Love It!', ur: 'خواب دیکھیں، رنگ بھریں، لطف اٹھائیں!' },
  { en: 'Little Hands, Big Imagination!', ur: 'ننھے ہاتھ، بڑا تخیل!' },
  { en: 'Your Colorful Adventure Begins Here!', ur: 'آپ کا رنگین سفر یہاں سے شروع ہوتا ہے!' },
  { en: 'Make Every Picture Magical!', ur: 'ہر تصویر کو جادوئی بنائیں!' },
  { en: 'Turn Your Imagination Into Art!', ur: 'اپنے خیال کو حسین آرٹ میں بدلیں!' },
  { en: 'Every Masterpiece Starts With One Color!', ur: 'ہر شاہکار ایک رنگ سے شروع ہوتا ہے!' },
];

/**
 * 12 dedicated welcome artworks completely separate from the 125 main coloring gallery pictures:
 * 5 studio 3D animated illustrations + 7 dedicated offline 3D character/castle scenes.
 */
export const WELCOME_ARTWORKS: WelcomeArtworkItem[] = [
  {
    id: 'wel_fashion_doll',
    title: 'Rainbow Fashion Doll',
    titleUr: 'قوسِ قزح فیشن ڈول',
    messageEn: 'Let Your Imagination Shine!',
    messageUr: 'اپنے تخیل کو روشن ہونے دیں!',
    accent: '#EC4899',
    kind: 'image',
    imageUrl: welcomeFashionDollImg,
  },
  {
    id: 'wel_magic_fairy',
    title: 'Lumina Forest Fairy',
    titleUr: 'جنگل کی جادوئی پری',
    messageEn: 'Create Your Own Magic!',
    messageUr: 'اپنا جادو خود تخلیق کریں!',
    accent: '#10B981',
    kind: 'image',
    imageUrl: welcomeMagicFairyImg,
  },
  {
    id: 'wel_cute_friends',
    title: 'Sunny Art Friends',
    titleUr: 'ننھے مصور دوست',
    messageEn: 'Little Hands, Big Imagination!',
    messageUr: 'ننھے ہاتھ، بڑا تخیل!',
    accent: '#F59E0B',
    kind: 'image',
    imageUrl: welcomeCuteFriendsImg,
  },
  {
    id: 'wel_crystal_horse',
    title: 'Pearl Sunrise Horse',
    titleUr: 'موتی جیسا سنہری گھوڑا',
    messageEn: 'Dream It. Color It. Love It!',
    messageUr: 'خواب دیکھیں، رنگ بھریں، لطف اٹھائیں!',
    accent: '#8B5CF6',
    kind: 'image',
    imageUrl: welcomeCrystalHorseImg,
  },
  {
    id: 'wel_fantasy_castle',
    title: 'Cloudtop Prism Castle',
    titleUr: 'بادلوں کا پرزم محل',
    messageEn: 'Your Colorful Adventure Begins Here!',
    messageUr: 'آپ کا رنگین سفر یہاں سے شروع ہوتا ہے!',
    accent: '#0EA5E9',
    kind: 'image',
    imageUrl: welcomeFantasyCastleImg,
  },
  {
    id: 'wel_princess_doll',
    title: 'Starlight Crown Princess',
    titleUr: 'ستاروں والی شہزادی گڑیا',
    messageEn: 'Make Every Picture Magical!',
    messageUr: 'ہر تصویر کو جادوئی بنائیں!',
    accent: '#A855F7',
    kind: 'cgi3d',
    spec: {
      id: 'wel_princess_doll',
      title: 'Starlight Crown Princess',
      titleUr: 'ستاروں والی شہزادی گڑیا',
      category: 'royal_fantasy',
      difficulty: 'medium',
      variant: 'queen',
      primaryColor: '#C084FC',
      secondaryColor: '#FDE047',
      accentColor: '#F472B6',
      skyTop: '#311068',
      skyMid: '#7E22CE',
      skyHorizon: '#FBCFE8',
      groundColor: '#4C1D95',
      ambientTint: '#F5D0FE',
      isNight: false,
    },
  },
  {
    id: 'wel_cute_kitten',
    title: 'Velvet Ribbon Kitten',
    titleUr: 'پیارا مخملی بلی کا بچہ',
    messageEn: 'Every Color Tells a Story!',
    messageUr: 'ہر رنگ ایک خوبصورت کہانی سناتا ہے!',
    accent: '#FB7185',
    kind: 'cgi3d',
    spec: {
      id: 'wel_cute_kitten',
      title: 'Velvet Ribbon Kitten',
      titleUr: 'پیارا مخملی بلی کا بچہ',
      category: 'animals',
      difficulty: 'easy',
      variant: 'puppy',
      primaryColor: '#FDBA74',
      secondaryColor: '#FFF7ED',
      accentColor: '#F43F5E',
      skyTop: '#0EA5E9',
      skyMid: '#7DD3FC',
      skyHorizon: '#FEF3C7',
      groundColor: '#4ADE80',
      ambientTint: '#FEF08A',
    },
  },
  {
    id: 'wel_starlight_owl',
    title: 'Moonbeam Little Owl',
    titleUr: 'چاندنی ننھا اُلّو',
    messageEn: 'Today Is Your Canvas!',
    messageUr: 'آج کا دن آپ کا کینوس ہے!',
    accent: '#6366F1',
    kind: 'cgi3d',
    spec: {
      id: 'wel_starlight_owl',
      title: 'Moonbeam Little Owl',
      titleUr: 'چاندنی ننھا اُلّو',
      category: 'birds',
      difficulty: 'easy',
      variant: 'owl',
      primaryColor: '#818CF8',
      secondaryColor: '#E0E7FF',
      accentColor: '#FBBF24',
      skyTop: '#0F172A',
      skyMid: '#312E81',
      skyHorizon: '#6366F1',
      groundColor: '#1E293B',
      ambientTint: '#C7D2FE',
      isNight: true,
    },
  },
  {
    id: 'wel_royal_palace',
    title: 'Sapphire Sky Palace',
    titleUr: 'نیلم آسمانی محل',
    messageEn: 'Turn Your Imagination Into Art!',
    messageUr: 'اپنے خیال کو حسین آرٹ میں بدلیں!',
    accent: '#38BDF8',
    kind: 'cgi3d',
    spec: {
      id: 'wel_royal_palace',
      title: 'Sapphire Sky Palace',
      titleUr: 'نیلم آسمانی محل',
      category: 'castles',
      difficulty: 'medium',
      variant: 'cloud',
      primaryColor: '#F8FAFC',
      secondaryColor: '#38BDF8',
      accentColor: '#F59E0B',
      skyTop: '#1D4ED8',
      skyMid: '#60A5FA',
      skyHorizon: '#FDE68A',
      groundColor: '#22C55E',
      ambientTint: '#BAE6FD',
    },
  },
  {
    id: 'wel_meadow_storybook',
    title: 'Golden Meadow Friends',
    titleUr: 'سنہری باغ کے ساتھی',
    messageEn: 'Every Masterpiece Starts With One Color!',
    messageUr: 'ہر شاہکار ایک رنگ سے شروع ہوتا ہے!',
    accent: '#22C55E',
    kind: 'cgi3d',
    spec: {
      id: 'wel_meadow_storybook',
      title: 'Golden Meadow Friends',
      titleUr: 'سنہری باغ کے ساتھی',
      category: 'storybook_adventures',
      difficulty: 'medium',
      variant: 'horse',
      primaryColor: '#F472B6',
      secondaryColor: '#34D399',
      accentColor: '#FBBF24',
      skyTop: '#0284C7',
      skyMid: '#38BDF8',
      skyHorizon: '#FDE047',
      groundColor: '#16A34A',
      ambientTint: '#BBF7D0',
    },
  },
  {
    id: 'wel_cartoon_creature',
    title: 'Bubbles Sky Creature',
    titleUr: 'پیارا جادوئی کردار',
    messageEn: 'Make Every Picture Magical!',
    messageUr: 'ہر تصویر کو جادوئی بنائیں!',
    accent: '#06B6D4',
    kind: 'cgi3d',
    spec: {
      id: 'wel_cartoon_creature',
      title: 'Bubbles Sky Creature',
      titleUr: 'پیارا جادوئی کردار',
      category: 'cartoon_3d_world',
      difficulty: 'easy',
      variant: 'dragon',
      primaryColor: '#22D3EE',
      secondaryColor: '#A855F7',
      accentColor: '#FDE047',
      skyTop: '#1E1B4B',
      skyMid: '#4338CA',
      skyHorizon: '#EC4899',
      groundColor: '#0F766E',
      ambientTint: '#A5F3FC',
    },
  },
  {
    id: 'wel_aurora_princess',
    title: 'Aurora Fairytale Ball',
    titleUr: 'ارورہ شاہی شہزادی',
    messageEn: 'Every Color Tells a Story!',
    messageUr: 'ہر رنگ ایک خوبصورت کہانی سناتا ہے!',
    accent: '#E11D48',
    kind: 'cgi3d',
    spec: {
      id: 'wel_aurora_princess',
      title: 'Aurora Fairytale Ball',
      titleUr: 'ارورہ شاہی شہزادی',
      category: 'princesses',
      difficulty: 'medium',
      variant: 'starlight',
      primaryColor: '#FB7185',
      secondaryColor: '#FEF08A',
      accentColor: '#C084FC',
      skyTop: '#4C1D95',
      skyMid: '#BE185D',
      skyHorizon: '#FDBA74',
      groundColor: '#3B0764',
      ambientTint: '#FECDD3',
    },
  },
];

const LAST_WELCOME_KEY = 'prismart_last_welcome_id_v1';

export function pickSessionWelcomeArtwork(): {
  artwork: WelcomeArtworkItem;
  message: { en: string; ur: string };
} {
  let lastId: string | null = null;
  try {
    lastId = localStorage.getItem(LAST_WELCOME_KEY);
  } catch {
    // Ignore storage restriction
  }
  const candidates = WELCOME_ARTWORKS.filter((item) => item.id !== lastId);
  const pool = candidates.length > 0 ? candidates : WELCOME_ARTWORKS;
  const artwork = pool[Math.floor(Math.random() * pool.length)];
  try {
    localStorage.setItem(LAST_WELCOME_KEY, artwork.id);
  } catch {
    // Ignore
  }
  const useItemMsg = Math.random() < 0.55;
  const msg = useItemMsg
    ? { en: artwork.messageEn, ur: artwork.messageUr }
    : WELCOME_MESSAGES[Math.floor(Math.random() * WELCOME_MESSAGES.length)];

  return { artwork, message: msg };
}

const welcomeRenderCache = new Map<string, string>();

export async function resolveWelcomeArtworkUrl(item: WelcomeArtworkItem): Promise<string> {
  if (item.kind === 'image' && item.imageUrl) {
    return item.imageUrl;
  }
  const mem = welcomeRenderCache.get(item.id);
  if (mem) return mem;

  const cacheKey = `welcome_v1_${item.id}`;
  const disk = await getCachedThumb(cacheKey);
  if (disk) {
    welcomeRenderCache.set(item.id, disk);
    return disk;
  }

  if (!item.spec) return welcomeFashionDollImg;

  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      try {
        const w = 720;
        const h = 960;
        const canvas = document.createElement('canvas');
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
        });
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.22;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setSize(w, h, false);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);
        const spec = item.spec!;
        scene.add(createSkyDome(spec));
        addStudioLights(scene, spec);

        switch (spec.category) {
          case 'royal_fantasy':
            buildRoyalFantasyScene(scene, camera, spec);
            break;
          case 'animals':
            buildAnimalScene(scene, camera, spec);
            break;
          case 'birds':
            buildBirdScene(scene, camera, spec);
            break;
          case 'castles':
            buildCastleScene(scene, camera, spec);
            break;
          case 'storybook_adventures':
            buildStorybookScene(scene, camera, spec);
            break;
          case 'cartoon_3d_world':
            buildCartoon3dScene(scene, camera, spec);
            break;
          default:
            buildPrincessScene(scene, camera, spec);
            break;
        }

        renderer.render(scene, camera);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        disposeSceneResources(scene);
        renderer.dispose();
        welcomeRenderCache.set(item.id, dataUrl);
        setCachedThumb(cacheKey, dataUrl);
        resolve(dataUrl);
      } catch {
        resolve(welcomeFashionDollImg);
      }
    });
  });
}
