/** L'iPhone rend parfois une page blanche quand on quitte l'appareil photo : elle est là, mais plus dessinée (Elisa, 28 déc. : « quand on
 *  quitte, ça devient blanc »). Un changement d'un cheveu, qu'on ne voit pas, l'oblige à la redessiner. */
export function redessiner() {
  const racine = document.getElementById('root')
  if (!racine) return
  for (const t of [0, 450]) window.setTimeout(() => {
    racine.style.opacity = '0.999'
    requestAnimationFrame(() => requestAnimationFrame(() => { racine.style.opacity = '' }))
  }, t)
}
