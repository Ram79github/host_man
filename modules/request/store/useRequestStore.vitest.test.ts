import { beforeEach, describe, expect, it } from "vitest";
import { REST_METHOD } from "@prisma/client";
import { getTabState, useRequestPlaygroundStore } from "./useRequestStore";

const initialTabs = [
  {
    id: "initial-request",
    title: "Request",
    method: REST_METHOD.GET,
    url: "https://echo.hoppscotch.io",
    unsavedChanges: false,
  },
];

beforeEach(() => {
  useRequestPlaygroundStore.setState({
    tabs: initialTabs,
    activeTabId: "initial-request",
    tabStates: {},
  });
});

describe("useRequestPlaygroundStore", () => {
  it("makes the first default tab visible on load", () => {
    const state = useRequestPlaygroundStore.getState();
    expect(state.tabs).toHaveLength(1);
    expect(state.activeTabId).toBe(state.tabs[0].id);
  });

  it("isolates response, loading, and error state per tab without marking tabs unsaved", () => {
    const store = useRequestPlaygroundStore.getState();
    store.addTab();
    const [tabA, tabB] = useRequestPlaygroundStore.getState().tabs;

    store.setTabLoading(tabA.id, true);
    store.setTabResponse(tabA.id, {
      success: true,
      requestRun: { id: "run-a", status: 200, statusText: "OK", body: "a" },
    });
    store.setTabError(tabB.id, "Network error");

    const state = useRequestPlaygroundStore.getState();
    expect(getTabState(state.tabStates, tabA.id)).toEqual({
      isLoading: true,
      response: {
        success: true,
        requestRun: { id: "run-a", status: 200, statusText: "OK", body: "a" },
      },
      error: null,
    });
    expect(getTabState(state.tabStates, tabB.id)).toEqual({
      isLoading: false,
      response: null,
      error: "Network error",
    });
    expect(state.tabs.find((tab) => tab.id === tabA.id)?.unsavedChanges).toBe(false);
  });

  it("activates the neighbor when closing the active tab and clears its state", () => {
    const store = useRequestPlaygroundStore.getState();
    store.addTab();
    store.addTab();
    const [tabA, tabB, tabC] = useRequestPlaygroundStore.getState().tabs;

    store.setTabError(tabB.id, "boom");
    store.setActiveTab(tabB.id);
    store.closeTab(tabB.id);

    let state = useRequestPlaygroundStore.getState();
    expect(state.activeTabId).toBe(tabC.id);
    expect(state.tabStates[tabB.id]).toBeUndefined();

    // Closing the last active tab activates its left neighbor
    store.closeTab(tabC.id);
    state = useRequestPlaygroundStore.getState();
    expect(state.activeTabId).toBe(tabA.id);

    // Closing the final tab leaves activeTabId null
    store.closeTab(tabA.id);
    state = useRequestPlaygroundStore.getState();
    expect(state.activeTabId).toBeNull();
    expect(state.tabs).toHaveLength(0);
  });

  it("keeps the active tab unchanged when closing an inactive tab", () => {
    const store = useRequestPlaygroundStore.getState();
    store.addTab();
    const [tabA, tabB] = useRequestPlaygroundStore.getState().tabs;

    store.setActiveTab(tabB.id);
    store.closeTab(tabA.id);

    expect(useRequestPlaygroundStore.getState().activeTabId).toBe(tabB.id);
  });

  it("attaches initial response only to the newly opened history tab", () => {
    const store = useRequestPlaygroundStore.getState();
    const response = {
      success: true,
      requestRun: { id: "run-1", status: 200, statusText: "OK", body: "{}" },
    };
    store.openRequestTab({
      id: "req-1",
      name: "Saved",
      method: REST_METHOD.GET,
      url: "https://api.example.com",
      body: null,
      headers: null,
      parameters: null,
      collectionId: "col-1",
    }, response);

    const state = useRequestPlaygroundStore.getState();
    expect(state.activeTabId).not.toBe("initial-request");
    expect(getTabState(state.tabStates, "initial-request").response).toBeNull();
    expect(getTabState(state.tabStates, state.activeTabId).response).toEqual(response);
  });
});
