/**
 * Période des fêtes : du 1er décembre au 1er janvier inclus (jour de l'An), selon la date locale de
 * l'appareil. Hopi porte alors son bonnet de Noël et le sapin apparaît sur l'écran d'accueil.
 */
export function isChristmasSeason(date: Date): boolean {
  const month = date.getMonth();
  return month === 11 || (month === 0 && date.getDate() === 1);
}
