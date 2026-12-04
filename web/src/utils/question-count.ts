/** The number of questions of a section, in words. */
/** A title block is words to read: it takes no answer and no number. */
export const isAnswerable = (type: string) => type !== "title_description";

export const countQuestions = (count: number) => (count === 1 ? "1 question" : `${count} questions`);
