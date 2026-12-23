import { LinesComponent } from '../lines/lines.component';
import { ExternalAction, ExternalActionFor } from './external-action';

interface Row {
  state: string;
}

class TestAction<TExternal, TMarks> implements ExternalAction<
  TExternal,
  TMarks
> {
  apply(external: TExternal, marks: TMarks): void {
    expect([external, marks]).toBeDefined();
  }

  remove(marks: TMarks): void {
    expect(marks).toBeDefined();
  }
}

type Marks = LinesComponent<Row, string>;
const forString = new TestAction<string, LinesComponent<Row>>();

/** An action that can be given to lines whose `external` is a string. */
type Fitting = ExternalActionFor<string, Marks>;

// Each statement fails the test build if its types are not as stated.
const forWiderType: Fitting = new TestAction<
  string | number,
  LinesComponent<Row>
>();
const forAnyMarks: Fitting = new TestAction<string, unknown>();
// @ts-expect-error: the action takes another type.
const forNumber: Fitting = new TestAction<number, LinesComponent<Row>>();
// @ts-expect-error: the action does not take every string.
const forOneString: Fitting = new TestAction<'AL', LinesComponent<Row>>();
// @ts-expect-error: the action is for lines of other rows.
const forOtherRows: Fitting = new TestAction<string, LinesComponent<number>>();
// @ts-expect-error: the action does not take a number.
const forStringOrNumber: ExternalActionFor<string | number, Marks> = forString;

/** Infers the type of the value as a template does. */
function bind<TExternal>(
  external: TExternal | null | undefined,
  actions: readonly ExternalActionFor<
    TExternal,
    LinesComponent<Row, TExternal>
  >[]
): number {
  return external ? actions.length : 0;
}

describe('ExternalActionFor', () => {
  it('is an external action that takes every value of the type', () => {
    expect([
      forWiderType,
      forAnyMarks,
      forNumber,
      forOneString,
      forOtherRows,
      forStringOrNumber,
    ]).toHaveSize(6);
    expect(bind('AL', [forString])).toBe(1);
    // @ts-expect-error: the value and the action have different types.
    expect(bind(1, [forString])).toBe(1);
  });
});
