# Appvärdena för bygget i WSL (kopierat från saturn-incident/ios-linux 2026-12-13, som i sin tur kommer från mobilfabriken).
#   . ios-linux/variant.sh [full|lite]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut-<APPNAMN>/<APPNAMN>.ipa).
# NAMN = namnet under ikonen (CFBundleDisplayName), samma som app/tools/variant.mjs.
VARIANT=${1:-full}
case "$VARIANT" in
  full) APPNAMN=JupiterIncident;     BUNDLE=io.eightbitcat.jupiterincident;      APPID=6843643256; NAMN="2011 Jupiter Incident"; SCHEMA=jupiterincident ;;
  lite) APPNAMN=JupiterIncidentLite; BUNDLE=io.eightbitcat.jupiterincident.lite; APPID=6843678986; NAMN="Jupiter Lite";          SCHEMA=jupiterincidentlite ;;
  *) echo "okänd variant «$VARIANT» (full eller lite)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
