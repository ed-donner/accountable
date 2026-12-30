import type { Texts } from "./en";

// Every text on screen in German. Typed as the English file's shape, so a missing or
// extra text fails the type check (G9). Informal "du", and Dashboard, Pipeline, Deal,
// Lead and Follow-up kept as German CRMs keep them (G11).

const rules = new Intl.PluralRules("de-DE");
const number = new Intl.NumberFormat("de-DE");

function counted(count: number, one: string, other: string) {
  return `${number.format(count)} ${rules.select(count) === "one" ? one : other}`;
}

export const de: Texts = {
  shell: {
    sections: {
      dashboard: "Dashboard",
      organizations: "Organisationen",
      contacts: "Kontakte",
      deals: "Deals",
      pipeline: "Pipeline",
    },
    sectionsLabel: "Bereiche",
    menu: "Menü",
    menuFor: (name) => `Menü für ${name}`,
    theme: "Design",
    themes: { light: "Hell", dark: "Dunkel", system: "System" },
    language: "Sprache",
    signOut: "Abmelden",
    missing: {
      page: "Diese Seite gibt es nicht mehr",
      organization: "Diese Organisation gibt es nicht mehr",
      contact: "Diesen Kontakt gibt es nicht mehr",
      deal: "Diesen Deal gibt es nicht mehr",
    },
    backTo: {
      page: "Zurück zum Dashboard",
      organization: "Zurück zu den Organisationen",
      contact: "Zurück zu den Kontakten",
      deal: "Zurück zu den Deals",
    },
    loadFailed: "Konnte nicht geladen werden.",
    refreshFailed: "Konnte nicht aktualisiert werden und ist vielleicht nicht mehr aktuell.",
    tryAgain: "Erneut versuchen",
    cancel: "Abbrechen",
    choose: "Auswählen",
    none: "Keine",
    notifications: "Benachrichtigungen",
    suggestions: "Vorschläge",
  },

  signIn: {
    title: "Anmelden",
    email: "E-Mail",
    password: "Passwort",
    enterEmail: "Gib deine E-Mail-Adresse ein",
    enterPassword: "Gib dein Passwort ein",
    submit: "Anmelden",
    localCopy: "Das ist eine lokale Kopie mit erfundenen Daten. Wähle, als wer du dich anmeldest.",
    failed: "Die Anmeldung hat nicht geklappt. Versuch es erneut.",
    messages: {
      "session-ended": "Deine Sitzung ist abgelaufen. Melde dich erneut an.",
      "wrong-details": "E-Mail-Adresse und Passwort passen nicht zusammen.",
      "no-sign-in-service": "Der Anmeldedienst ist nicht erreichbar. Prüfe deine Internetverbindung.",
      "too-many-tries": "Zu viele Versuche. Warte eine Minute und versuch es erneut.",
    },
  },

  errors: {
    connection: {
      shared: "Accountable ist nicht erreichbar. Prüfe deine Internetverbindung.",
      local: "Accountable ist nicht erreichbar. Prüfe, ob es noch läuft.",
    },
    saveFailed: {
      shared: "Konnte nicht gespeichert werden. Prüfe deine Internetverbindung.",
      local: "Konnte nicht gespeichert werden. Prüfe, ob Accountable noch läuft.",
    },
    signedOut: "Deine Sitzung ist abgelaufen. Melde dich erneut an.",
    fields: "Prüfe das Formular.",
    missing: "Diesen Eintrag gibt es nicht mehr.",
    server: "Etwas ist schiefgelaufen.",
    formUnreadable: "Das Formular konnte nicht geöffnet werden. Versuch es erneut.",
    moveFailed: "Der Deal konnte nicht verschoben werden und ist wieder an seinem Platz.",
  },

  crm: {
    stages: {
      new: "Neu",
      qualified: "Qualifiziert",
      proposal: "Angebot",
      negotiation: "Verhandlung",
      won: "Gewonnen",
      lost: "Verloren",
    },
    statuses: { lead: "Lead", qualified: "Qualifiziert", customer: "Kunde" },
    activityTypes: { note: "Notiz", call: "Anruf", email: "E-Mail", stage: "Phasenwechsel" },

    records: {
      organizations: {
        add: "Organisation hinzufügen",
        addNamed: (name) => `„${name}“ hinzufügen`,
        search: "Organisationen durchsuchen",
        noMatch: "Keine Organisationen gefunden.",
        empty: "Noch keine Organisationen. Füge die erste hinzu.",
      },
      contacts: {
        add: "Kontakt hinzufügen",
        addNamed: (name) => `„${name}“ hinzufügen`,
        search: "Kontakte durchsuchen",
        noMatch: "Keine Kontakte gefunden.",
        empty: "Noch keine Kontakte. Füge den ersten hinzu.",
      },
      deals: {
        add: "Deal hinzufügen",
        addNamed: (name) => `„${name}“ hinzufügen`,
        search: "Deals durchsuchen",
        noMatch: "Keine Deals gefunden.",
        empty: "Noch keine Deals. Füge den ersten hinzu.",
      },
    },

    table: {
      clearSearch: "Suche löschen",
      actions: "Aktionen",
      range: (first, last, total) => `${number.format(first)}–${number.format(last)} von ${number.format(total)}`,
      previous: "Zurück",
      next: "Weiter",
      edit: (name) => `${name} bearbeiten`,
      delete: (name) => `${name} löschen`,
      filterByStatus: "Nach Status filtern",
      all: "Alle",
      showEveryStage: "Alle Phasen zeigen",
      stageOnly: {
        new: "Nur Deals in Neu",
        qualified: "Nur qualifizierte Deals",
        proposal: "Nur Deals im Angebot",
        negotiation: "Nur Deals in Verhandlung",
        won: "Nur gewonnene Deals",
        lost: "Nur verlorene Deals",
      },
    },

    columns: {
      name: "Name",
      industry: "Branche",
      website: "Website",
      contacts: "Kontakte",
      openDeals: "Offene Deals",
      openValue: "Offener Wert",
      lastActivity: "Letzte Aktivität",
      organization: "Organisation",
      jobTitle: "Position",
      email: "E-Mail",
      phone: "Telefon",
      status: "Status",
      mainContact: "Hauptkontakt",
      stage: "Phase",
      value: "Wert",
      probability: "Chance",
      expectedRevenue: "Erwarteter Umsatz",
      closeDate: "Abschlussdatum",
    },

    record: {
      edit: "Bearbeiten",
      delete: "Löschen",
      details: "Details",
      contacts: "Kontakte",
      deals: "Deals",
      addContact: "Kontakt hinzufügen",
      addDeal: "Deal hinzufügen",
      noContacts: "Noch keine Kontakte.",
      noDeals: "Noch keine Deals.",
      nothingHappened: "Hier ist noch nichts passiert.",
      nothingLogged: "Noch nichts erfasst.",
      late: "Verspätet",
      addedBy: (name) => `Hinzugefügt von ${name} am `,
      added: "Hinzugefügt am ",
      changedBy: (name) => `Zuletzt geändert von ${name} am `,
      changed: "Zuletzt geändert am ",
    },

    timeline: {
      title: "Verlauf",
      logActivity: "Aktivität erfassen",
      loadMoreFailed: "Weitere Einträge konnten nicht geladen werden.",
      showMore: "Mehr zeigen",
      by: (name) => ` von ${name}`,
      followUp: "Follow-up",
      done: "Erledigt",
      overdue: "Überfällig",
      markDone: (description) => `${description} als erledigt markieren`,
      markNotDone: (description) => `${description} als nicht erledigt markieren`,
      edit: (description) => `${description} bearbeiten`,
      delete: (description) => `${description} löschen`,
      stageChange: (from, to) => `Verschoben von ${from} nach ${to}`,
    },

    forms: {
      labels: {
        name: "Name",
        website: "Website",
        industry: "Branche",
        notes: "Notizen",
        organization: "Organisation",
        email: "E-Mail",
        phone: "Telefon",
        jobTitle: "Position",
        status: "Status",
        mainContact: "Hauptkontakt",
        stage: "Phase",
        value: "Wert",
        probability: "Wahrscheinlichkeit",
        closeDate: "Abschlussdatum",
        type: "Art",
        when: "Wann",
        description: "Beschreibung",
        followUpDate: "Follow-up-Datum",
        done: "Erledigt",
      },
      errors: {
        name: "Gib einen Namen ein",
        website: "Gib eine Website-Adresse ein, zum Beispiel https://example.com",
        email: "Gib eine gültige E-Mail-Adresse ein",
        organization: "Wähle eine Organisation",
        mainContact: "Wähle einen Hauptkontakt",
        stage: "Wähle eine Phase",
        status: "Wähle einen Status",
        value: "Gib einen ganzen Dollarbetrag ein, null oder mehr",
        probability: "Gib eine ganze Zahl von 0 bis 100 ein",
        closeDate: "Wähle ein Abschlussdatum",
        futureClose: "Ein gewonnener oder verlorener Deal kann kein Abschlussdatum in der Zukunft haben",
        type: "Wähle eine Art",
        description: "Gib eine Beschreibung ein",
        when: "Wähle, wann es passiert ist",
        followUpDate: "Gib ein gültiges Datum ein",
        recordGone: "Diesen Eintrag gibt es nicht mehr",
        plainText: "Verwende hier nur einfachen Text",
        contactOrDeal: "Wähle einen Kontakt oder einen Deal, nicht beides",
        checkField: "Prüfe dieses Feld",
      },
      organization: {
        add: "Organisation hinzufügen",
        edit: "Organisation bearbeiten",
        save: "Organisation speichern",
        saved: "Organisation gespeichert.",
      },
      contact: {
        add: "Kontakt hinzufügen",
        edit: "Kontakt bearbeiten",
        save: "Kontakt speichern",
        saved: "Kontakt gespeichert.",
      },
      deal: { add: "Deal hinzufügen", edit: "Deal bearbeiten", save: "Deal speichern", saved: "Deal gespeichert." },
      activity: {
        add: "Aktivität erfassen",
        edit: "Aktivität bearbeiten",
        save: "Aktivität speichern",
        saved: "Aktivität gespeichert.",
      },
      chooseOrganization: "Organisation auswählen",
      chooseMainContact: "Hauptkontakt auswählen",
    },

    delete: {
      title: (name) => `${name} löschen?`,
      activityTitle: (description) => `„${description}“ löschen?`,
      checking: "Verknüpfungen werden geprüft…",
      checkFailed: "Die Verknüpfungen konnten nicht geprüft werden, deshalb kann gerade nichts gelöscht werden.",
      organization: (contacts, deals) =>
        `${counted(contacts, "Kontakt", "Kontakte")} und ${counted(deals, "Deal", "Deals")} bleiben erhalten, ohne Organisation. Das lässt sich nicht rückgängig machen.`,
      contact: (deals, activities) =>
        `${counted(deals, "Deal bleibt", "Deals bleiben")} erhalten, ohne Hauptkontakt. ${counted(activities, "Aktivität zu diesem Kontakt wird", "Aktivitäten zu diesem Kontakt werden")} gelöscht. Das lässt sich nicht rückgängig machen.`,
      deal: (activities, stageChanges) =>
        `${counted(activities, "Aktivität", "Aktivitäten")} und ${counted(stageChanges, "Phasenwechsel", "Phasenwechsel")} werden gelöscht. Das lässt sich nicht rückgängig machen.`,
      wonDeal: (activities, stageChanges, revenue) =>
        `${counted(activities, "Aktivität", "Aktivitäten")} und ${counted(stageChanges, "Phasenwechsel", "Phasenwechsel")} werden gelöscht. Der Umsatz von ${revenue} verschwindet aus dem Dashboard. Das lässt sich nicht rückgängig machen.`,
      activity:
        "Die Aktivität wird aus jedem Verlauf und aus dem Dashboard entfernt. Das lässt sich nicht rückgängig machen.",
      confirm: {
        organization: "Organisation löschen",
        contact: "Kontakt löschen",
        deal: "Deal löschen",
        activity: "Aktivität löschen",
      },
      deleted: {
        organization: "Organisation gelöscht.",
        contact: "Kontakt gelöscht.",
        deal: "Deal gelöscht.",
        activity: "Aktivität gelöscht.",
      },
    },

    search: {
      label: "Organisationen, Kontakte und Deals durchsuchen",
      placeholder: "Suchen",
      results: "Suchergebnisse",
      headings: { organizations: "Organisationen", contacts: "Kontakte", deals: "Deals" },
      seeAll: {
        organizations: (count) => `Alle ${number.format(count)} Organisationen zeigen`,
        contacts: (count) => `Alle ${number.format(count)} Kontakte zeigen`,
        deals: (count) => `Alle ${number.format(count)} Deals zeigen`,
      },
      failed: "Die Suche hat nicht geklappt. Versuch es erneut.",
      noMatch: (text) => `Keine Organisationen, Kontakte oder Deals passen zu „${text}“.`,
    },

    pipeline: {
      openPipeline: "Offene Pipeline",
      expectedRevenue: "Erwarteter Umsatz",
      empty: "Noch keine Deals. Füge den ersten hinzu.",
      instructions:
        "Drück die Leertaste, um einen Deal aufzunehmen, beweg ihn mit den Pfeiltasten und drück die Leertaste, um ihn abzulegen. Drück Enter, um ihn zu öffnen.",
      expected: (amount) => `Erwartet ${amount}`,
      addDeal: "Deal hinzufügen",
      addDealTo: (stage) => `Deal zu ${stage} hinzufügen`,
      card: (name, organization) => `${name}, ${organization ?? "keine Organisation"}`,
      draggable: "verschiebbarer Deal",
      late: "Verspätet",
      moved: {
        won: "Als gewonnen markiert. Abschlussdatum auf heute gesetzt.",
        lost: "Als verloren markiert. Abschlussdatum auf heute gesetzt.",
      },
      nowCustomer: (name) => `${name} ist jetzt Kunde.`,
      pickedUp: (name) => `${name} aufgenommen.`,
      over: (name, stage) => `${name} ist über ${stage}.`,
      offBoard: (name) => `${name} ist über keiner Spalte mehr.`,
      dropped: (name, stage) => `${name} wurde in ${stage} abgelegt.`,
      cancelled: (name) => `Verschieben von ${name} abgebrochen.`,
    },

    dashboard: {
      summary: (overdue, late) => {
        const followUps =
          overdue === 0 ? "Keine Follow-ups überfällig" : `${counted(overdue, "Follow-up", "Follow-ups")} überfällig`;
        const deals = late === 0 ? "kein Deal verspätet" : `${counted(late, "Deal", "Deals")} verspätet`;
        return `${followUps} und ${deals}.`;
      },
      revenueWon: "Gewonnener Umsatz",
      revenueWonIn: (month) => `Gewonnener Umsatz im ${month}`,
      lastMonth: (month, figure) => `${month} ${figure}`,
      revenueEmpty: "Der Umsatz erscheint hier, sobald du einen Deal gewonnen hast.",
      openPipeline: "Offene Pipeline",
      openDeals: (count) => counted(count, "offener Deal", "offene Deals"),
      expectedRevenue: "Erwarteter Umsatz",
      shareOfPipeline: (share) => `${share} der offenen Pipeline`,
      openThePipeline: "Pipeline öffnen",
      bandDeals: (count) => counted(count, "Deal", "Deals"),
      dealsWon: "Gewonnene Deals",
      dealsWonIn: (month) => `Gewonnene Deals im ${month}`,
      winsEmpty: "Gewonnene Deals erscheinen hier Monat für Monat.",
      salesFunnel: "Sales-Funnel",
      funnelNote: "Wert, der jede Phase erreicht, und der Anteil, der weitergeht",
      funnelEmpty: "Deals erscheinen hier, sobald du welche hinzugefügt hast.",
      followUps: "Follow-ups",
      followUpCounts: (overdue, upcoming) =>
        `${number.format(overdue)} überfällig, ${number.format(upcoming)} anstehend`,
      noFollowUps: "Keine Follow-ups fällig.",
      overdue: "Überfällig",
      today: "Heute",
      markDone: (description) => `${description} als erledigt markieren`,
      recentActivity: "Letzte Aktivitäten",
      nothingYet: "Noch ist nichts passiert.",
    },

    charts: {
      revenue: (amount) => `Gewonnener Umsatz pro Monat in den letzten 12 Monaten, bisher ${amount} in diesem Monat`,
      dealsWon: (count) =>
        `Gewonnene Deals pro Monat in den letzten 12 Monaten, bisher ${number.format(count)} in diesem Monat`,
      soFar: "bisher",
      monthSoFar: (month) => `${month} bisher`,
      deals: (count) => counted(count, "Deal", "Deals"),
      tableCaption: "Gewonnener Umsatz und gewonnene Deals pro Monat",
      month: "Monat",
      revenueWon: "Gewonnener Umsatz",
      dealsWonColumn: "Gewonnene Deals",
      funnel: (summary) => `Sales-Funnel, Wert, der jede Phase erreicht: ${summary}`,
      funnelStage: (stage, amount) => `${stage} ${amount}`,
      reached: (stage) => `${stage} erreicht`,
    },
  },
};
