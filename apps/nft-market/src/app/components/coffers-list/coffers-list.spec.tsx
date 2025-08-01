import { render } from "@testing-library/react";

import COffersList from "./coffers-list";

describe("COffersList", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<COffersList />);
    expect(baseElement).toBeTruthy();
  });
});
