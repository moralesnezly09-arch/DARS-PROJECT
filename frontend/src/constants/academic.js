
export const CICS_PROGRAMS = [
  {
    value: "BSIT",
    label:
      "BSIT — Bachelor of Science in Information Technology",
  },
  {
    value: "BSIS",
    label:
      "BSIS — Bachelor of Science in Information Systems",
  },
];

export const CICS_PROGRAM_VALUES = CICS_PROGRAMS.map(
  (program) => program.value
);

export const getProgramLabel = (program) => {
  const normalizedProgram = String(program || "")
    .trim()
    .toUpperCase();

  return (
    CICS_PROGRAMS.find(
      (item) => item.value === normalizedProgram
    )?.label || normalizedProgram
  );
};

export const isCicsProgram = (program) =>
  CICS_PROGRAM_VALUES.includes(
    String(program || "").trim().toUpperCase()
  );