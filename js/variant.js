// Vilken app det här är. Fullversionen (och webben): LITE = false. Lite-appen (Carl 2026-12-06: «exakt kopia av den
// första fast den ska vara gratis och ge spelaren det första minipusslet»): app/build.mjs skriver LITE = true i www
// när APPVARIANT=lite. Lite har inga köp och ingen självuppdatering (ett paket skulle annars göra den till fullversionen).
export const LITE = false;
