import type { Locale } from "./paths";
import type { ExamGroup } from "./domain.mjs";

const es = {
  name: "Exámenes anteriores",
  home: "Todas las materias",
  browseAll: "Ver todas las materias",
  chooseSchool: "Elegir escuela",
  changeSchool: "Cambiar escuela",
  homeIntro: "Exámenes anteriores del TEC, organizados por escuela y materia. Busca por nombre o código y abre los enunciados y soluciones disponibles en PDF.",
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
const en: typeof es = {
  name: "Past exams",
  home: "All courses",
  browseAll: "View all courses",
  chooseSchool: "Choose a school",
  changeSchool: "Change school",
  homeIntro: "Past TEC exams, organized by school and course. Search by name or code to open available question papers and solutions as PDFs.",
  schools: "Schools",
  privacy: "Privacy",
  settings: "Settings",
  close: "Close",
  intro: "Browse the archive by course, school, or course code.",
  search: "Find a course",
  placeholder: "Course name or code",
  results: "courses",
  noResults: "No courses match your search. Try another name or course code.",
  exams: "exams",
  exam: "exam",
  subjects: "courses",
  course: "Course",
  school: "School",
  statement: "Questions",
  solution: "Solution",
  credits: "credits",
  retired: "Discontinued course",
  independent: "An independent project, with no affiliation to TEC.",
  contact: "Message me on Telegram",
  light: "Light",
  dark: "Dark",
  system: "System",
  appearance: "Appearance",
  openPdf: "Open PDF",
  loadingPdf: "Loading preview…",
  unknownProfessor: "Summer · professor not specified",
  coordinated: "Coordinated exams",
  summer: "Summer",
  semester: "Semester",
  skip: "Skip to content",
};
export const strings = (locale: Locale) => (locale === "es" ? es : en);

export function examLabel(exam: ExamGroup, locale: Locale) {
  let label =
    exam.parcial === "RP"
      ? locale === "es"
        ? "Reposición"
        : "Make-up exam"
      : exam.parcial === "S"
        ? locale === "es"
          ? "Suficiencia"
          : "Proficiency exam"
        : `${locale === "es" ? "Parcial" : "Exam"} ${exam.parcial.slice(1)}`;
  if (exam.variant === "extraordinario")
    label += locale === "es" ? " · Extraordinario" : " · Extraordinary";
  if (exam.variation) label += ` · ${exam.variation}`;
  return label;
}
