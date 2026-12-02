# STOXA Interactive Demo

## How Local Preview worked

Local Preview created a development-only router under `/preview/site` and `/preview/onboarding`. The API client diverted requests to in-browser fixtures there. This let the same registration, sign-in, checkout, activation, and workspace screens run with a sample account, a verification code, and simulated payments. The workspace already supported navigation, app access based on plan modules, pins, appearance, and app search. Work and Space relied on capabilities that were absent from the fixture workspace response. The preview router, API interception, and technical controls were all tied to the development build.

## Public route and data

`/demo` lazy-loads the shared workspace shell and routes with a demo runtime. That route supplies a fictional identity and a scoped workspace directly. The Local Preview hub now points its workspace demonstration to this route. Its developer onboarding scenario remains available for testing registration and checkout.

Industries come from the public industry registry. Plan prices, modules, and operational capacity come from the same published catalogue configuration used by Pricing. Role names match the organisation roles. Departments, sample branch names, employees, and the rules that scope the sample records belong to the demo fixture. Record access intersects the selected plan, industry, department, role, and branch. The shared app launcher reconciles pins whenever the allowed applications change.

Application records use a shared transaction reference across related apps. Work shows the records visible in the current perspective. Approved sample records update in both views. Global search covers the accessible app registry and sample records. Visitors can add or edit a sample record without launching actual module operations.

The current catalogue defines users, branches, registers, and business modules. Space displays the selected plan and sample branch scope. Space types, creation rights, collaboration, and limits need published Space entitlements before the demo can show them as plan capabilities.

## Isolation

The demo route sits outside the authentication, onboarding, and subscription providers. It keeps its scenario, records, pins, and appearance in the current tab’s memory. The shared API client also returns a local rejection for calls made from a demo route. Sessions and billing actions remain behind the authenticated workspace route, where the server authorises real resources.

Reset restores the original records, perspective, and appearance. Leaving the route, reloading, or remaining idle for 20 minutes clears the active demo state. Each tab has its own state and can add up to 40 sample records per industry. The registration link carries only the public plan code into the normal signup journey.
