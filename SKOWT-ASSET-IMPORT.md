# Skowt asset import for AurumAscend

This project uses Supabase Storage bucket `aurum-assets` for public game artwork. The website reads the registered asset metadata from `public.aa_assets`; it does not fetch Skowt pages directly in visitors' browsers.

## Download from Skowt

1. Open a normal browser and sign in to Skowt with Discord. The Skowt FAQ says Discord login and membership in its Discord server are required to use downloads.
2. Open the Genshin Impact asset library and choose the desired asset categories. For character cards, use the Character Cards category. For the main full-body figure, prefer Splash Art. For other interface images, choose Elements, Items, Skills and Talents.
3. Download Official or Fanmade assets as appropriate. Do not mix fan-made images with official game art without retaining creator attribution.
4. Keep the original archive as a backup. Skowt has no public API; the site FAQ directs users to browser downloads.

Sources:
- https://skowt.cc/games/genshin-impact
- https://skowt.cc/games/genshin-impact/character-cards
- https://skowt.cc/faq

## Storage layout

Unpack the images and upload them to Storage → `aurum-assets` using these paths:

```text
characters/<character-slug>/splash-art.webp
characters/<character-slug>/portrait.webp
characters/<character-slug>/card.webp
characters/<character-slug>/icon.webp
characters/<character-slug>/skill-normal.webp
characters/<character-slug>/skill-elemental.webp
characters/<character-slug>/skill-burst.webp
characters/<character-slug>/talent-passive-1.webp
materials/<material-slug>.webp
elements/<element-slug>.webp
```

Use the internal character IDs already in `public.aa_characters` as character slugs (for example `furina`, `nahida`, `raiden`). Use lowercase Latin slugs for material names. If a pack contains PNG/JPG instead of WebP, keep the same basename and original extension; the Storage bucket already accepts PNG, JPEG, WebP and AVIF.

## Register uploaded images

After upload, run `supabase/register-skowt-assets.sql` once in Supabase → SQL Editor. It registers files in `public.aa_assets` and uses WebP first when several formats exist for the same asset. The SQL can be run again after later uploads.

The frontend:
- prefers full-size Splash Art/portrait assets over cards and icons;
- uses `object-fit: contain` and centers the character;
- displays the element icon behind the character (or a themed symbol if no element image exists);
- shows active talent icons beside the three talent-level controls;
- uses material icons in the planner and PNG export.

## Attribution and usage

Skowt's FAQ says assets should be credited to Skowt as the source, while rights remain with HoYoverse or the respective fan-made creator. It also says commercial use requires checking and obtaining permission from the publisher. AurumAscend should therefore retain the Skowt source credit and must not imply ownership of these images.
