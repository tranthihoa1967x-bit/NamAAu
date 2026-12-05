import heroNamMoiDenImg from '../assets/images/hero_nam_moi_den_1796458912662.jpg';
import nmdFreshImg from '../assets/images/nam_moi_den_tuoi_1796458912022.jpg';
import nmdFreezeDriedImg from '../assets/images/nam_moi_den_say_thang_hoa_1796458911410.jpg';
import nmdSeasoningImg from '../assets/images/nam_moi_den_bot_nem_1796458912891.jpg';
import nmdTeaImg from '../assets/images/nam_moi_den_tra_thao_moc_1796458914191.jpg';
import cultivationLabImg from '../assets/images/story_cultivation_lab_1796457741985.jpg';

export const STORE_MEDIA = {
  hero: heroNamMoiDenImg,
  cultivation: cultivationLabImg,
  freezeDriedFeature: nmdFreezeDriedImg,
} as const;

export const PRODUCT_IMAGE_MAP: Record<string, string> = {
  'nmd-fresh': nmdFreshImg,
  'nmd-freeze-dried': nmdFreezeDriedImg,
  'nmd-seasoning': nmdSeasoningImg,
  'nmd-tea': nmdTeaImg,
};
