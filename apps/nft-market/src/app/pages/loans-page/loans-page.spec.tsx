import { render } from "@testing-library/react";

import LoansPage from "./loans-page";

describe("LoansPage", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<LoansPage />);
    expect(baseElement).toBeTruthy();
  });
});
