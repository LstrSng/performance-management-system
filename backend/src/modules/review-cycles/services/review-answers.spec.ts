import type { ReviewAnswerDto, ReviewQuestionDto } from '@pms/shared-types';
import { describe, expect, it } from 'vitest';
import { decodeAnswers, encodeAnswers, fitIssues, missingRequired } from './review-answers.js';

const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const OFTEN = guid(901);
const RARELY = guid(902);

const question = (questionId: string, questionType: ReviewQuestionDto['questionType'], isRequired = true): ReviewQuestionDto => ({
  questionId,
  prompt: 'Pick',
  questionType,
  isRequired,
  allowNotObserved: false,
  options: [
    { optionId: OFTEN, label: 'Often' },
    { optionId: RARELY, label: 'Rarely' },
  ],
});

const answer = (questionId: string, values: Partial<ReviewAnswerDto>): ReviewAnswerDto => ({
  questionId,
  score: null,
  writtenAnswer: null,
  optionId: null,
  isNotObserved: false,
  ...values,
});

const MANY = guid(1);
const ONE = guid(2);
const TITLE = guid(3);
const questions = [question(MANY, 'multi_select'), question(ONE, 'dropdown'), question(TITLE, 'title_description', false)];
const codes = (answers: ReviewAnswerDto[]) => fitIssues(questions, answers).map((issue) => issue.code);

describe('multi select answers', () => {
  it('keeps the chosen options as a list, and reads them back', () => {
    const stored = encodeAnswers([answer(MANY, { optionIds: [OFTEN, RARELY] })]);

    expect(stored).toEqual({ [MANY]: [OFTEN, RARELY] });
    expect(decodeAnswers(questions, stored)).toEqual([answer(MANY, { optionIds: [OFTEN, RARELY] })]);
  });

  it('counts an empty list as not answered', () => {
    expect(encodeAnswers([answer(MANY, { optionIds: [] })])).toEqual({});
    expect(missingRequired([questions[0]!], [answer(MANY, { optionIds: [] })]).map((issue) => issue.code)).toEqual(['REQUIRED']);
    expect(missingRequired([questions[0]!], [answer(MANY, { optionIds: [OFTEN] })])).toEqual([]);
  });

  it('takes listed options only, and no other kind of value', () => {
    expect(codes([answer(MANY, { optionIds: [OFTEN] })])).toEqual([]);
    expect(codes([answer(MANY, { optionIds: [OFTEN, guid(999)] })])).toEqual(['UNKNOWN_OPTION']);
    expect(codes([answer(MANY, { optionId: OFTEN })])).toEqual(['WRONG_TYPE']);
    expect(codes([answer(MANY, { score: 3 })])).toEqual(['WRONG_TYPE']);
  });
});

describe('dropdown answers', () => {
  it('holds one option, like a multiple choice', () => {
    expect(codes([answer(ONE, { optionId: OFTEN })])).toEqual([]);
    expect(codes([answer(ONE, { optionIds: [OFTEN] })])).toEqual(['WRONG_TYPE']);
    expect(decodeAnswers(questions, { [ONE]: RARELY })).toEqual([answer(ONE, { optionId: RARELY })]);
  });
});

describe('a title block', () => {
  it('takes no answer, and is never missing', () => {
    expect(codes([answer(TITLE, { writtenAnswer: 'x' })])).toEqual(['WRONG_TYPE']);
    expect(decodeAnswers(questions, { [TITLE]: 'x' })).toEqual([]);
    expect(missingRequired([questions[2]!], [])).toEqual([]);
  });
});
