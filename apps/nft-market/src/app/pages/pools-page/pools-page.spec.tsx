import { render } from "@testing-library/react";

import PoolsPage from "./pools-page";

describe("PoolsPage", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<PoolsPage />);
    expect(baseElement).toBeTruthy();
  });
});
