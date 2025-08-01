import { render } from "@testing-library/react";

import CollectionsPage from "./collections-page";

describe("CollectionsPage", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<CollectionsPage />);
    expect(baseElement).toBeTruthy();
  });
});
