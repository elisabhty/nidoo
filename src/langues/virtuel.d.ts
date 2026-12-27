declare module 'virtual:langue/*' { const dico: Record<string, string>; export default dico }
declare module 'virtual:recettes/*' { const dico: Record<string, string>; export default dico }
declare module 'virtual:aliments' { const dico: Record<string, string[]>; export default dico }
declare module 'virtual:langues-siri' { const t: { langues: string[]; lignes: string[][]; noms: string }; export default t }
