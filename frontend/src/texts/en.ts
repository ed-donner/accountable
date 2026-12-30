// Every text on screen in English, the default language (G9). Each other language's
// file has exactly these keys. The wording here is what the screens have always shown.

const rules = new Intl.PluralRules("en-US");

/** Counts in English have always been written without separators. */
function counted(count: number, one: string, other: string) {
  return `${count} ${rules.select(count) === "one" ? one : other}`;
}

export const en = {
  shell: {
    sections: {
      dashboard: "Dashboard",
      organizations: "Organizations",
      contacts: "Contacts",
      deals: "Deals",
      pipeline: "Pipeline",
    },
    sectionsLabel: "Sections",
    menu: "Menu",
    menuFor: (name: string) => `Menu for ${name}`,
    theme: "Theme",
    themes: { light: "Light", dark: "Dark", system: "System" },
    language: "Language",
    signOut: "Sign out",
    missing: {
      page: "This page no longer exists",
      organization: "This organization no longer exists",
      contact: "This contact no longer exists",
      deal: "This deal no longer exists",
    },
    backTo: {
      page: "Back to Dashboard",
      organization: "Back to Organizations",
      contact: "Back to Contacts",
      deal: "Back to Deals",
    },
    loadFailed: "Couldn't load this.",
    refreshFailed: "Couldn't refresh this, so it may be out of date.",
    tryAgain: "Try again",
    cancel: "Cancel",
    choose: "Choose",
    none: "None",
    /** Sonner's region for messages, and cmdk's list in a picker. Only screen readers hear them. */
    notifications: "Notifications",
    suggestions: "Suggestions",
  },

  signIn: {
    title: "Sign in",
    email: "Email",
    password: "Password",
    enterEmail: "Enter your email",
    enterPassword: "Enter your password",
    submit: "Sign in",
    localCopy: "This is a local copy with made-up data. Choose who to sign in as.",
    failed: "Couldn't sign in. Try again.",
    messages: {
      "session-ended": "Your session has ended. Sign in again.",
      "wrong-details": "That email and password don't match.",
      "no-sign-in-service": "Can't reach the sign-in service. Check your internet connection.",
      "too-many-tries": "Too many tries. Wait a minute and try again.",
    },
  },

  errors: {
    /** The shared app is reached over the internet, and the local copy runs on this computer (N5). */
    connection: {
      shared: "Can't reach Accountable. Check your internet connection.",
      local: "Can't reach Accountable. Check that it's still running.",
    },
    saveFailed: {
      shared: "Couldn't save that. Check your internet connection.",
      local: "Couldn't save that. Check that Accountable is still running.",
    },
    signedOut: "Your session has ended. Sign in again.",
    fields: "Check the form.",
    missing: "That record no longer exists.",
    server: "Something went wrong.",
    formUnreadable: "Couldn't open the form. Try again.",
    moveFailed: "Couldn't move that deal, so it's back where it was.",
  },

  crm: {
    stages: {
      new: "New",
      qualified: "Qualified",
      proposal: "Proposal",
      negotiation: "Negotiation",
      won: "Won",
      lost: "Lost",
    },
    statuses: { lead: "Lead", qualified: "Qualified", customer: "Customer" },
    activityTypes: { note: "Note", call: "Call", email: "Email", stage: "Stage change" },

    records: {
      organizations: {
        add: "Add organization",
        addNamed: (name: string) => `Add "${name}"`,
        search: "Search organizations",
        noMatch: "No organizations match.",
        empty: "No organizations yet. Add the first one.",
      },
      contacts: {
        add: "Add contact",
        addNamed: (name: string) => `Add "${name}"`,
        search: "Search contacts",
        noMatch: "No contacts match.",
        empty: "No contacts yet. Add the first one.",
      },
      deals: {
        add: "Add deal",
        addNamed: (name: string) => `Add "${name}"`,
        search: "Search deals",
        noMatch: "No deals match.",
        empty: "No deals yet. Add the first one.",
      },
    },

    table: {
      clearSearch: "Clear search",
      actions: "Actions",
      range: (first: number, last: number, total: number) => `${first}-${last} of ${total}`,
      previous: "Previous",
      next: "Next",
      edit: (name: string) => `Edit ${name}`,
      delete: (name: string) => `Delete ${name}`,
      filterByStatus: "Filter by status",
      all: "All",
      showEveryStage: "Show every stage",
      stageOnly: {
        new: "New deals only",
        qualified: "Qualified deals only",
        proposal: "Proposal deals only",
        negotiation: "Negotiation deals only",
        won: "Won deals only",
        lost: "Lost deals only",
      },
    },

    columns: {
      name: "Name",
      industry: "Industry",
      website: "Website",
      contacts: "Contacts",
      openDeals: "Open deals",
      openValue: "Open value",
      lastActivity: "Last activity",
      organization: "Organization",
      jobTitle: "Job title",
      email: "Email",
      phone: "Phone",
      status: "Status",
      mainContact: "Main contact",
      stage: "Stage",
      value: "Value",
      probability: "Probability",
      expectedRevenue: "Expected revenue",
      closeDate: "Close date",
    },

    record: {
      edit: "Edit",
      delete: "Delete",
      details: "Details",
      contacts: "Contacts",
      deals: "Deals",
      addContact: "Add contact",
      addDeal: "Add deal",
      noContacts: "No contacts yet.",
      noDeals: "No deals yet.",
      nothingHappened: "Nothing has happened here yet.",
      nothingLogged: "Nothing logged yet.",
      late: "Late",
      /** Followed by the date. */
      addedBy: (name: string) => `Added by ${name} on `,
      added: "Added ",
      changedBy: (name: string) => `Last changed by ${name} on `,
      changed: "Last changed ",
    },

    timeline: {
      title: "Timeline",
      logActivity: "Log activity",
      loadMoreFailed: "Couldn't load more.",
      showMore: "Show more",
      by: (name: string) => ` by ${name}`,
      followUp: "Follow up",
      done: "Done",
      overdue: "Overdue",
      markDone: (description: string) => `Mark ${description} done`,
      markNotDone: (description: string) => `Mark ${description} not done`,
      edit: (description: string) => `Edit ${description}`,
      delete: (description: string) => `Delete ${description}`,
      stageChange: (from: string, to: string) => `Moved from ${from} to ${to}`,
    },

    forms: {
      labels: {
        name: "Name",
        website: "Website",
        industry: "Industry",
        notes: "Notes",
        organization: "Organization",
        email: "Email",
        phone: "Phone",
        jobTitle: "Job title",
        status: "Status",
        mainContact: "Main contact",
        stage: "Stage",
        value: "Value",
        probability: "Probability",
        closeDate: "Close date",
        type: "Type",
        when: "When",
        description: "Description",
        followUpDate: "Follow-up date",
        done: "Done",
      },
      errors: {
        name: "Enter a name",
        website: "Enter a website address, such as https://example.com",
        email: "Enter a valid email address",
        organization: "Choose an organization",
        mainContact: "Choose a main contact",
        stage: "Choose a stage",
        status: "Choose a status",
        value: "Enter a whole number of dollars, zero or more",
        probability: "Enter a whole number from 0 to 100",
        closeDate: "Choose a close date",
        futureClose: "A won or lost deal can't have a close date in the future",
        type: "Choose a type",
        description: "Enter a description",
        when: "Choose when it happened",
        followUpDate: "Enter a valid date",
        recordGone: "That record no longer exists",
        plainText: "Use plain text here",
        contactOrDeal: "Choose a contact or a deal, not both",
        checkField: "Check this field",
      },
      organization: {
        add: "Add organization",
        edit: "Edit organization",
        save: "Save organization",
        saved: "Organization saved.",
      },
      contact: { add: "Add contact", edit: "Edit contact", save: "Save contact", saved: "Contact saved." },
      deal: { add: "Add deal", edit: "Edit deal", save: "Save deal", saved: "Deal saved." },
      activity: { add: "Log activity", edit: "Edit activity", save: "Save activity", saved: "Activity saved." },
      chooseOrganization: "Choose an organization",
      chooseMainContact: "Choose a main contact",
    },

    delete: {
      title: (name: string) => `Delete ${name}?`,
      activityTitle: (description: string) => `Delete "${description}"?`,
      checking: "Checking what's linked…",
      checkFailed: "Couldn't check what's linked, so this can't be deleted right now.",
      organization: (contacts: number, deals: number) =>
        `Its ${counted(contacts, "contact", "contacts")} and ${counted(deals, "deal", "deals")} will stay, with no organization. This can't be undone.`,
      contact: (deals: number, activities: number) =>
        `Their ${counted(deals, "deal", "deals")} will stay, with no main contact. ${counted(activities, "activity", "activities")} logged on this contact will be deleted. This can't be undone.`,
      deal: (activities: number, stageChanges: number) =>
        `Its ${counted(activities, "activity", "activities")} and ${counted(stageChanges, "stage-change entry", "stage-change entries")} will be deleted. This can't be undone.`,
      wonDeal: (activities: number, stageChanges: number, revenue: string) =>
        `Its ${counted(activities, "activity", "activities")} and ${counted(stageChanges, "stage-change entry", "stage-change entries")} will be deleted. Its revenue of ${revenue} will leave the dashboard. This can't be undone.`,
      activity: "It will be removed from every timeline and from the dashboard. This can't be undone.",
      confirm: {
        organization: "Delete organization",
        contact: "Delete contact",
        deal: "Delete deal",
        activity: "Delete activity",
      },
      deleted: {
        organization: "Organization deleted.",
        contact: "Contact deleted.",
        deal: "Deal deleted.",
        activity: "Activity deleted.",
      },
    },

    search: {
      label: "Search organizations, contacts and deals",
      placeholder: "Search",
      results: "Search results",
      headings: { organizations: "Organizations", contacts: "Contacts", deals: "Deals" },
      seeAll: {
        organizations: (count: number) => `See all ${count} organizations`,
        contacts: (count: number) => `See all ${count} contacts`,
        deals: (count: number) => `See all ${count} deals`,
      },
      failed: "Couldn't search. Try again.",
      noMatch: (text: string) => `No organizations, contacts or deals match "${text}".`,
    },

    pipeline: {
      openPipeline: "Open pipeline",
      expectedRevenue: "Expected revenue",
      empty: "No deals yet. Add the first one.",
      instructions:
        "Press Space to pick up a deal, use the arrow keys to move it, and press Space to drop it. Press Enter to open it.",
      expected: (amount: string) => `Expected ${amount}`,
      addDeal: "Add deal",
      addDealTo: (stage: string) => `Add deal to ${stage}`,
      card: (name: string, organization: string | null) => `${name}, ${organization ?? "no organization"}`,
      draggable: "draggable deal",
      late: "Late",
      moved: {
        won: "Marked as Won. Close date set to today.",
        lost: "Marked as Lost. Close date set to today.",
      },
      nowCustomer: (name: string) => `${name} is now a customer.`,
      /** What screen readers hear during a drag. */
      pickedUp: (name: string) => `Picked up ${name}.`,
      over: (name: string, stage: string) => `${name} is over ${stage}.`,
      offBoard: (name: string) => `${name} is no longer over a column.`,
      dropped: (name: string, stage: string) => `${name} was dropped in ${stage}.`,
      cancelled: (name: string) => `Moving ${name} was cancelled.`,
    },

    dashboard: {
      summary: (overdue: number, late: number) => {
        const followUps = overdue === 0 ? "No follow-ups" : counted(overdue, "follow-up", "follow-ups");
        const deals = late === 0 ? "no deals" : counted(late, "deal", "deals");
        return `${followUps} overdue and ${deals} running late.`;
      },
      revenueWon: "Revenue won",
      revenueWonIn: (month: string) => `Revenue won in ${month}`,
      lastMonth: (month: string, figure: string) => `${month} ${figure}`,
      revenueEmpty: "Revenue will show here once you've won a deal.",
      openPipeline: "Open pipeline",
      openDeals: (count: number) => counted(count, "open deal", "open deals"),
      expectedRevenue: "Expected revenue",
      shareOfPipeline: (share: string) => `${share} of open pipeline`,
      openThePipeline: "Open the pipeline",
      bandDeals: (count: number) => counted(count, "deal", "deals"),
      dealsWon: "Deals won",
      dealsWonIn: (month: string) => `Deals won in ${month}`,
      winsEmpty: "Wins will show here month by month.",
      salesFunnel: "Sales funnel",
      funnelNote: "Value reaching each stage, and the share carried forward",
      funnelEmpty: "Deals will show here once you've added some.",
      followUps: "Follow-ups",
      followUpCounts: (overdue: number, upcoming: number) => `${overdue} overdue, ${upcoming} upcoming`,
      noFollowUps: "No follow-ups due.",
      overdue: "Overdue",
      today: "Today",
      markDone: (description: string) => `Mark ${description} done`,
      recentActivity: "Recent activity",
      nothingYet: "Nothing has happened yet.",
    },

    charts: {
      revenue: (amount: string) =>
        `Revenue won per month for the last 12 months, ending at ${amount} so far this month`,
      dealsWon: (count: number) => `Deals won per month for the last 12 months, with ${count} so far this month`,
      soFar: "so far",
      monthSoFar: (month: string) => `${month} so far`,
      deals: (count: number) => counted(count, "deal", "deals"),
      tableCaption: "Revenue and deals won per month",
      month: "Month",
      revenueWon: "Revenue won",
      dealsWonColumn: "Deals won",
      funnel: (summary: string) => `Sales funnel, value reaching each stage: ${summary}`,
      funnelStage: (stage: string, amount: string) => `${stage} ${amount}`,
      reached: (stage: string) => `reached ${stage}`,
    },
  },
};

export type Texts = typeof en;
