import type { ExamGroup } from "./domain.mjs";

export const labels = {
  name: "Exámenes anteriores",
  home: "Inicio",
  schools: "Escuelas",
  privacy: "Privacidad",
  settings: "Ajustes",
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
  course: "Materia",
  school: "Escuela",
  statement: "Enunciado",
  solution: "Solución",
  credits: "créditos",
  retired: "Materia descontinuada",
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

export function examLabel(exam: ExamGroup) {
  let label =
    exam.parcial === "RP"
      ? "Reposición"
      : exam.parcial === "S"
        ? "Suficiencia"
        : `Parcial ${exam.parcial.slice(1)}`;
  if (exam.variant === "extraordinario") label += " · Extraordinario";
  if (exam.variation) label += ` · ${exam.variation}`;
  return label;
}
