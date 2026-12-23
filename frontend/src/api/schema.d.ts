// Généré par « npm run api-types » à partir du backend. Ne pas modifier à la main.

export interface paths {
    "/api/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Health */
        get: operations["health_api_health_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/organizations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List All */
        get: operations["list_all_api_organizations_get"];
        put?: never;
        /** Create */
        post: operations["create_api_organizations_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/organizations/{organization_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read */
        get: operations["read_api_organizations__organization_id__get"];
        put?: never;
        post?: never;
        /** Delete */
        delete: operations["delete_api_organizations__organization_id__delete"];
        options?: never;
        head?: never;
        /** Update */
        patch: operations["update_api_organizations__organization_id__patch"];
        trace?: never;
    };
    "/api/contacts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List All */
        get: operations["list_all_api_contacts_get"];
        put?: never;
        /** Create */
        post: operations["create_api_contacts_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/contacts/{contact_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read */
        get: operations["read_api_contacts__contact_id__get"];
        put?: never;
        post?: never;
        /** Delete */
        delete: operations["delete_api_contacts__contact_id__delete"];
        options?: never;
        head?: never;
        /** Update */
        patch: operations["update_api_contacts__contact_id__patch"];
        trace?: never;
    };
    "/api/deals": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List All */
        get: operations["list_all_api_deals_get"];
        put?: never;
        /** Create */
        post: operations["create_api_deals_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/deals/{deal_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read */
        get: operations["read_api_deals__deal_id__get"];
        put?: never;
        post?: never;
        /** Delete */
        delete: operations["delete_api_deals__deal_id__delete"];
        options?: never;
        head?: never;
        /** Update */
        patch: operations["update_api_deals__deal_id__patch"];
        trace?: never;
    };
    "/api/deals/{deal_id}/move": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Move */
        post: operations["move_api_deals__deal_id__move_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/activities": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Create */
        post: operations["create_api_activities_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/activities/{activity_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Delete */
        delete: operations["delete_api_activities__activity_id__delete"];
        options?: never;
        head?: never;
        /** Update */
        patch: operations["update_api_activities__activity_id__patch"];
        trace?: never;
    };
    "/api/dashboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read */
        get: operations["read_api_dashboard_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** Activity */
        Activity: {
            /** Id */
            id: number;
            /**
             * Type
             * @enum {string}
             */
            type: "note" | "call" | "email" | "stage_change";
            /** Description */
            description: string;
            /**
             * Occurred At
             * Format: date-time
             */
            occurred_at: string;
            /** Follow Up Date */
            follow_up_date: string | null;
            /** Done */
            done: boolean;
            /** Is Overdue */
            is_overdue: boolean;
            contact: components["schemas"]["Link"] | null;
            deal: components["schemas"]["Link"] | null;
        };
        /** ActivityCreate */
        ActivityCreate: {
            /**
             * Type
             * @enum {string}
             */
            type: "note" | "call" | "email";
            /** Description */
            description: string;
            /**
             * Occurred At
             * Format: date-time
             */
            occurred_at: string;
            /** Contact Id */
            contact_id?: number | null;
            /** Deal Id */
            deal_id?: number | null;
            /** Follow Up Date */
            follow_up_date?: string | null;
            /**
             * Done
             * @default false
             */
            done?: boolean;
        };
        /** ActivityUpdate */
        ActivityUpdate: {
            /**
             * Type
             * @default note
             * @enum {string}
             */
            type?: "note" | "call" | "email";
            /**
             * Description
             * @default
             */
            description?: string;
            /**
             * Occurred At
             * Format: date-time
             */
            occurred_at?: string;
            /** Follow Up Date */
            follow_up_date?: string | null;
            /**
             * Done
             * @default false
             */
            done?: boolean;
        };
        /** Contact */
        Contact: {
            /** Id */
            id: number;
            /** Name */
            name: string;
            /** Email */
            email: string;
            /** Phone */
            phone: string;
            /** Job Title */
            job_title: string;
            /**
             * Status
             * @enum {string}
             */
            status: "lead" | "qualified" | "customer";
            organization: components["schemas"]["Link"] | null;
            /** Deal Count */
            deal_count: number;
            /** Activity Count */
            activity_count: number;
        };
        /** ContactCreate */
        ContactCreate: {
            /** Name */
            name: string;
            /**
             * Email
             * @default
             */
            email?: string;
            /**
             * Phone
             * @default
             */
            phone?: string;
            /**
             * Job Title
             * @default
             */
            job_title?: string;
            /** Organization Id */
            organization_id?: number | null;
            /**
             * Status
             * @default lead
             * @enum {string}
             */
            status?: "lead" | "qualified" | "customer";
        };
        /** ContactPage */
        ContactPage: {
            /** Id */
            id: number;
            /** Name */
            name: string;
            /** Email */
            email: string;
            /** Phone */
            phone: string;
            /** Job Title */
            job_title: string;
            /**
             * Status
             * @enum {string}
             */
            status: "lead" | "qualified" | "customer";
            organization: components["schemas"]["Link"] | null;
            /** Deal Count */
            deal_count: number;
            /** Activity Count */
            activity_count: number;
            /** Deals */
            deals: components["schemas"]["Deal"][];
            /** Activities */
            activities: components["schemas"]["Activity"][];
        };
        /** ContactUpdate */
        ContactUpdate: {
            /**
             * Name
             * @default
             */
            name?: string;
            /**
             * Email
             * @default
             */
            email?: string;
            /**
             * Phone
             * @default
             */
            phone?: string;
            /**
             * Job Title
             * @default
             */
            job_title?: string;
            /** Organization Id */
            organization_id?: number | null;
            /**
             * Status
             * @default lead
             * @enum {string}
             */
            status?: "lead" | "qualified" | "customer";
        };
        /** Dashboard */
        Dashboard: {
            key_figures: components["schemas"]["KeyFigures"];
            /** Months */
            months: components["schemas"]["Month"][];
            /** Funnel */
            funnel: components["schemas"]["FunnelStep"][];
            /** Follow Ups */
            follow_ups: components["schemas"]["Activity"][];
            /** Recent Activities */
            recent_activities: components["schemas"]["Activity"][];
        };
        /** Deal */
        Deal: {
            /** Id */
            id: number;
            /** Name */
            name: string;
            stage: components["schemas"]["Stage"];
            /** Value Cents */
            value_cents: number;
            /** Probability */
            probability: number;
            /** Close Date */
            close_date: string | null;
            /** Position */
            position: number;
            lost_from_stage: components["schemas"]["Stage"] | null;
            organization: components["schemas"]["Link"] | null;
            contact: components["schemas"]["Link"] | null;
            /** Activity Count */
            activity_count: number;
            /** Is Overdue */
            is_overdue: boolean;
        };
        /** DealCreate */
        DealCreate: {
            /** Name */
            name: string;
            /** Organization Id */
            organization_id?: number | null;
            /** Contact Id */
            contact_id?: number | null;
            /** @default new */
            stage?: components["schemas"]["Stage"];
            /**
             * Value
             * @default 0
             */
            value?: string;
            /**
             * Probability
             * @default 0
             */
            probability?: number | string;
            /** Close Date */
            close_date?: string | null;
        };
        /** DealMove */
        DealMove: {
            stage: components["schemas"]["Stage"];
            /** Position */
            position: number;
        };
        /** DealPage */
        DealPage: {
            /** Id */
            id: number;
            /** Name */
            name: string;
            stage: components["schemas"]["Stage"];
            /** Value Cents */
            value_cents: number;
            /** Probability */
            probability: number;
            /** Close Date */
            close_date: string | null;
            /** Position */
            position: number;
            lost_from_stage: components["schemas"]["Stage"] | null;
            organization: components["schemas"]["Link"] | null;
            contact: components["schemas"]["Link"] | null;
            /** Activity Count */
            activity_count: number;
            /** Is Overdue */
            is_overdue: boolean;
            /** Activities */
            activities: components["schemas"]["Activity"][];
        };
        /** DealUpdate */
        DealUpdate: {
            /**
             * Name
             * @default
             */
            name?: string;
            /** Organization Id */
            organization_id?: number | null;
            /** Contact Id */
            contact_id?: number | null;
            /** @default new */
            stage?: components["schemas"]["Stage"];
            /**
             * Value
             * @default 0
             */
            value?: string;
            /**
             * Probability
             * @default 0
             */
            probability?: number | string;
            /** Close Date */
            close_date?: string | null;
        };
        /** FunnelStep */
        FunnelStep: {
            stage: components["schemas"]["Stage"];
            /** Value Cents */
            value_cents: number;
        };
        /** HTTPValidationError */
        HTTPValidationError: {
            /** Detail */
            detail?: components["schemas"]["ValidationError"][];
        };
        /** KeyFigures */
        KeyFigures: {
            /** Won Value Cents */
            won_value_cents: number;
            /** Won Count */
            won_count: number;
            /** Open Value Cents */
            open_value_cents: number;
            /** Expected Value Cents */
            expected_value_cents: number;
        };
        /** Link */
        Link: {
            /** Id */
            id: number;
            /** Name */
            name: string;
        };
        /** Month */
        Month: {
            /** Month */
            month: string;
            /** Won Value Cents */
            won_value_cents: number;
            /** Won Count */
            won_count: number;
        };
        /** Organization */
        Organization: {
            /** Id */
            id: number;
            /** Name */
            name: string;
            /** Website */
            website: string;
            /** Industry */
            industry: string;
            /** Notes */
            notes: string;
            /** Contact Count */
            contact_count: number;
            /** Deal Count */
            deal_count: number;
            /** Open Value Cents */
            open_value_cents: number;
        };
        /** OrganizationCreate */
        OrganizationCreate: {
            /** Name */
            name: string;
            /**
             * Website
             * @default
             */
            website?: string;
            /**
             * Industry
             * @default
             */
            industry?: string;
            /**
             * Notes
             * @default
             */
            notes?: string;
        };
        /** OrganizationPage */
        OrganizationPage: {
            /** Id */
            id: number;
            /** Name */
            name: string;
            /** Website */
            website: string;
            /** Industry */
            industry: string;
            /** Notes */
            notes: string;
            /** Contact Count */
            contact_count: number;
            /** Deal Count */
            deal_count: number;
            /** Open Value Cents */
            open_value_cents: number;
            /** Contacts */
            contacts: components["schemas"]["Contact"][];
            /** Deals */
            deals: components["schemas"]["Deal"][];
        };
        /** OrganizationUpdate */
        OrganizationUpdate: {
            /**
             * Name
             * @default
             */
            name?: string;
            /**
             * Website
             * @default
             */
            website?: string;
            /**
             * Industry
             * @default
             */
            industry?: string;
            /**
             * Notes
             * @default
             */
            notes?: string;
        };
        /**
         * Stage
         * @enum {string}
         */
        Stage: "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
        /** ValidationError */
        ValidationError: {
            /** Location */
            loc: (string | number)[];
            /** Message */
            msg: string;
            /** Error Type */
            type: string;
            /** Input */
            input?: unknown;
            /** Context */
            ctx?: Record<string, never>;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    health_api_health_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        [key: string]: string;
                    };
                };
            };
        };
    };
    list_all_api_organizations_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Organization"][];
                };
            };
        };
    };
    create_api_organizations_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrganizationCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OrganizationPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    read_api_organizations__organization_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                organization_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OrganizationPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_api_organizations__organization_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                organization_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_api_organizations__organization_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                organization_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrganizationUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OrganizationPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_all_api_contacts_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Contact"][];
                };
            };
        };
    };
    create_api_contacts_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ContactCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ContactPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    read_api_contacts__contact_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                contact_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ContactPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_api_contacts__contact_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                contact_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_api_contacts__contact_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                contact_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ContactUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ContactPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_all_api_deals_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Deal"][];
                };
            };
        };
    };
    create_api_deals_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DealCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DealPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    read_api_deals__deal_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                deal_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DealPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_api_deals__deal_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                deal_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_api_deals__deal_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                deal_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DealUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DealPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    move_api_deals__deal_id__move_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                deal_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DealMove"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DealPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_api_activities_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ActivityCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Activity"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_api_activities__activity_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                activity_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_api_activities__activity_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                activity_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ActivityUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Activity"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    read_api_dashboard_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Dashboard"];
                };
            };
        };
    };
}
