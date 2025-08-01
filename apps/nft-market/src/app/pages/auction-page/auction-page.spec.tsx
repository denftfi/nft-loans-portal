import { render } from "@testing-library/react";

import AuctionPage from "./auction-page";

describe("AuctionPage", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<AuctionPage />);
    expect(baseElement).toBeTruthy();
  });
});
