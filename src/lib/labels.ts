import type { ExamGroup } from "./domain.mjs";

export const labels = {
  name: "Exámenes anteriores",
  statistics: "Estadísticas",
  statisticsDescription: "El archivo en números y los últimos exámenes agregados.",
  pdfs: "PDFs",
  recentlyAdded: "Exámenes recién agregados",
  recentAdditionsDescription: "Las fechas indican cuándo se agregaron los archivos al repositorio.",
  noRecentAdditions: "No hay fechas de archivos agregados disponibles.",
  addedFiles: "archivos agregados",
  addedFile: "archivo agregado",
  home: "Inicio",
  schools: "Escuelas",
  privacy: "Privacidad",
  settings: "Ajustes",
  filterExams: "Filtrar exámenes",
  showExams: "Mostrar",
  allExams: "Todos los exámenes",
  close: "Cerrar",
  intro: "Consulta el archivo por materia, escuela o código de curso.",
  search: "Buscar una materia",
  placeholder: "Nombre o código de materia",
  results: "materias",
  noResults:
    "No encontramos materias con esa búsqueda. Prueba otro nombre o código.",
  exams: "exámenes",
  exam: "examen",
  subjects: "materias",
  subjectsHeading: "Materias",
  course: "Materia",
  school: "Escuela",
  statement: "Enunciado",
  solution: "Solución",
  credits: "créditos",
  retired: "Materia descontinuada",
  currentCourse: "Materia vigente",
  independent: "Proyecto independiente, sin asociación con el TEC.",
  contact: "Escríbeme por Telegram",
  light: "Claro",
  dark: "Oscuro",
  system: "Sistema",
  appearance: "Apariencia",
  openPdf: "Abrir PDF",
  loadingPdf: "Cargando vista previa…",
  unknownProfessor: "Verano · profesor no indicado",
  coordinated: "Cátedra",
  summer: "Verano",
  semester: "Semestre",
  skip: "Saltar al contenido",
};

export function partialLabel(partial: string) {
  return partial === "RP"
    ? "Reposición"
    : partial === "S"
      ? "Suficiencia"
      : `Parcial ${partial.slice(1)}`;
}

export function examLabel(exam: ExamGroup) {
  let label = partialLabel(exam.parcial);
  if (exam.variant === "extraordinario") label += " · Extraordinario";
  if (exam.variation) label += ` · ${exam.variation}`;
  return label;
}
