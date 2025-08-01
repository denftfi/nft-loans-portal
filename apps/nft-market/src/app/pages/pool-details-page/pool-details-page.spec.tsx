import { render } from "@testing-library/react";

import PoolDetailsPage from "./pool-details-page";

describe("PoolDetailsPage", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<PoolDetailsPage />);
    expect(baseElement).toBeTruthy();
  });
});
