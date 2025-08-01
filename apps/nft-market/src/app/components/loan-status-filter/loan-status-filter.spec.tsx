import { render } from "@testing-library/react";

import LoanStatusFilter from "./loan-status-filter";

describe("LoanStatusFilter", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<LoanStatusFilter />);
    expect(baseElement).toBeTruthy();
  });
});
