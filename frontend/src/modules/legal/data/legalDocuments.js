import { legalPaths } from '../../../constants/routePaths.js'

const dataProtectionAct = {
  label: 'Kenya Data Protection Act, 2019',
  href: 'https://new.kenyalaw.org/akn/ke/act/2019/24/eng@2022-12-31/source.pdf',
}

const generalRegulations = {
  label: 'Kenya Data Protection (General) Regulations, 2021',
  href: 'https://www.odpc.go.ke/wp-content/uploads/2024/03/THE-DATA-PROTECTION-GENERAL-REGULATIONS-2021-1.pdf',
}

const contact = { label: 'info@stoxa.com', href: 'mailto:info@stoxa.com' }

const terms = {
  title: 'STOXA Terms and Conditions',
  introduction: 'These terms cover access to STOXA and paid organisation subscriptions. STOXA operates under the NOIRCESS brand. Your service order identifies the provider and its address.',
  sections: [
    {
      title: 'The agreement and your authority',
      paragraphs: [
        'The agreement is between the legal entity named as the STOXA provider on the order and the subscribing organisation. The accepted terms, the order and any applicable Data Processing Agreement govern the service. The order specifies the plan, price, billing cycle and any agreed service commitments.',
        'You must have authority to register the organisation and commit to a purchase on its behalf. Review the details, make any corrections and retain a copy of the agreement when you order. The provider will supply a confirmation and a copy of the agreement where required by law.',
      ],
    },
    {
      title: 'Accounts and authorised users',
      paragraphs: [
        'Provide accurate registration information and keep it up to date. The organisation is responsible for authorising its users, managing their access and using the service within the plan’s user allowance. Users must protect their credentials, keep accounts individual and report suspected unauthorised access promptly.',
      ],
    },
    {
      title: 'Plans, payments and renewal',
      paragraphs: [
        'The checkout summary identifies the subscribed modules, included users, amount due, currency, taxes or mandatory fees, billing cycle and any recurring charge. Review it before authorising payment. Paid access starts when payment is confirmed and the workspace is available.',
        'Renewal applies only on the terms disclosed and agreed at checkout or in the order. The order will explain how to cancel, when a cancellation takes effect and any agreed refund conditions. The provider will give notice of material changes to renewal pricing before those changes take effect. Statutory cancellation, refund and other mandatory rights remain available where they apply.',
      ],
    },
    {
      title: 'Using STOXA',
      paragraphs: [
        'The provider grants the organisation and its authorised users access to the features included in its plan for the subscription period. The organisation must use the service lawfully and have the rights and permissions needed for the information it supplies. Users must respect other users’ privacy and the intellectual property rights of others.',
        'Do not use STOXA to distribute malware, seek unauthorised access, circumvent access controls or interfere with the service. The provider may restrict access where reasonably necessary to address a security incident, unlawful use or a material breach. Where practicable, the provider will explain the reason and allow the organisation to resolve it.',
      ],
    },
    {
      title: 'Organisation data and intellectual property',
      paragraphs: [
        'As between the parties, the organisation retains its rights in the data it provides. It authorises the provider to process that data to deliver, secure and support the service under the agreement and applicable law. The provider and its licensors retain their rights in the STOXA software, documentation and branding.',
        'Each party will protect the other’s confidential information and use it for purposes of the agreement. The Privacy Policy explains how the provider handles personal data for its own purposes. The Data Processing Agreement supplies the additional terms for personal data processed on the organisation’s documented instructions.',
      ],
      links: [{ label: 'Data Processing Agreement', to: legalPaths.dpa }],
    },
    {
      title: 'Support, availability and ending access',
      paragraphs: [
        'The agreed plan or order defines the support arrangements and any service levels. Planned maintenance, feature changes and outages will be communicated where appropriate. If the agreement ends, the organisation may request a copy of eligible organisation data within the export arrangements agreed in the order. Personal data processed for that organisation is returned or deleted as provided in the Data Processing Agreement and applicable law.',
      ],
    },
    {
      title: 'Responsibility, disputes and changes',
      paragraphs: [
        'Each party is responsible for its obligations and liabilities under the agreement and applicable law. Mandatory statutory protections apply, including any remedies or liabilities that cannot lawfully be excluded or limited. Parties are encouraged to contact each other promptly to resolve a dispute. Kenyan law and the competent Kenyan courts apply, subject to any mandatory rights to use another forum or process.',
        'The provider will notify the organisation of material changes to these terms and state when they will apply. Where a further agreement is required, the provider will obtain it before applying the change.',
      ],
      links: [contact, {
        label: 'Kenya Consumer Protection Act, 2012',
        href: 'https://new.kenyalaw.org/akn/ke/act/2012/46/eng@2015-10-01/source',
      }, {
        label: 'Kenya Information and Communications Act',
        href: 'https://new.kenyalaw.org/akn/ke/act/1998/2/eng@2009-01-02/source',
      }],
    },
  ],
}

const privacy = {
  title: 'STOXA Privacy Policy',
  introduction: 'This policy explains how NOIRCESS handles personal information when you visit STOXA, contact us, register an account or use the service. For privacy questions or requests, email info@stoxa.com.',
  sections: [
    {
      title: 'Who handles your information',
      paragraphs: [
        'The STOXA provider acts as a controller when deciding how to handle enquiries, waitlist signups, account administration, billing and service security. When an organisation supplies personal data for its own business operations and directs its use in STOXA, that organisation generally acts as controller and the provider acts as its processor. Contact that organisation about decisions it makes about its records.',
      ],
    },
    {
      title: 'What we collect and how we use it',
      items: [
        'Enquiries. We ask for your name, email, subject and message so we can answer your request and follow up. Handling the enquiry may be necessary to take steps towards an agreement at your request or for our legitimate interest in responding to enquiries, subject to your rights.',
        'Waitlist. Providing your email for launch updates is optional. We use it to send the updates you requested, based on your consent. You can withdraw consent through the unsubscribe option in those communications or by contacting us.',
        'Registration and account access. We request your name, email address, phone number and a password to set up, verify and secure your account. Required details are needed to complete registration. The confirmation password is checked in the form. STOXA uses the email address you provide to deliver a verification code.',
        'Organisation and billing information. If you register an organisation or subscribe, we may request business contact details, your selected plan and billing preferences. Payment references, amounts and transaction status may be used to administer your subscription and meet applicable accounting or tax obligations. Required payment information is needed to activate a paid plan.',
        'Service and security information. We may use necessary authentication state, device or connection details and service activity to keep accounts secure, diagnose failures and detect misuse. This use is based on service necessity, a legal obligation or a documented legitimate interest, as appropriate.',
      ],
    },
    {
      title: 'Who receives information and where it is processed',
      paragraphs: [
        'Access is restricted to personnel who need the information for the stated purposes. STOXA may share information with hosting, communication, support and payment providers for their assigned functions. Where applicable, your organisation’s authorised administrators can manage your access and see account information needed for that purpose. We may disclose information to a public authority when legally required.',
        'You can ask for details about the recipients, processing locations and safeguards that apply to your data. STOXA will transfer personal data outside Kenya only on a lawful basis and with the safeguards required under Kenyan law. Additional restrictions apply to sensitive information and any processing that the law requires to be carried out in Kenya.',
      ],
    },
    {
      title: 'Retention and security',
      paragraphs: [
        'We keep enquiries for the time needed to answer and follow up. We keep waitlist details to send the requested updates and record opt-outs. We keep account, subscription and security records for as long as needed to provide and protect the service, meet legal obligations or resolve disputes. We then delete or anonymise data under the applicable retention schedule.',
        'We use technical and organisational safeguards appropriate to the risk, including controls for authorised access, transmission security and incident handling.',
      ],
    },
    {
      title: 'Your rights and choices',
      paragraphs: [
        'You can ask to be informed about processing and request access to or correction of your personal data. Where applicable, you can object to or restrict processing, ask for erasure or a portable copy, withdraw consent, and challenge decisions that are based solely on automated processing. Withdrawal applies to future use based on consent. Account and marketing choices are separate.',
        'To make a request, contact STOXA. We may need to confirm your identity before acting on a request. For records controlled by your organisation, direct the request to your organisation first. You can also file a complaint with Kenya’s Office of the Data Protection Commissioner.',
      ],
      links: [contact, { label: 'File a complaint with the ODPC', href: 'https://www.odpc.go.ke/file-a-complaint/' }],
    },
    {
      title: 'Children and changes to this notice',
      paragraphs: [
        'STOXA’s owner registration is intended for authorised adult business representatives. If processing information about children becomes necessary for a service feature, the provider must put the applicable legal authorisations, notices and safeguards in place before that processing begins.',
        'We will communicate material changes to this policy as required. The references below describe the Kenyan data protection framework that applies to the policy.',
      ],
      links: [dataProtectionAct, generalRegulations],
    },
  ],
}

const dpa = {
  title: 'STOXA Data Processing Agreement',
  introduction: 'This Data Processing Agreement forms part of the STOXA service agreement for personal data processed on behalf of a subscribing organisation. The subscribing organisation is the controller and the entity providing STOXA under the service agreement is the processor. The service agreement identifies the parties, applicable dates and agreed processing schedules.',
  sections: [
    {
      title: 'Scope, processing details and controller rights',
      paragraphs: [
        'The controller determines the lawful purposes and means of processing and remains responsible for lawful collection, notices and instructions. The processor will process organisation personal data only for the agreed service under this addendum. Activities in which the provider determines its own purposes, such as administering its own customer contacts and billing, are governed by the applicable privacy notice and law.',
      ],
      items: [
        'Subject matter and purpose. Provide, maintain, secure and support the subscribed STOXA workspace and the business operations covered by the order.',
        'Nature of processing. Receive, store, organise, retrieve, transmit, back up, export and delete data as necessary to perform the service and follow instructions.',
        'Duration. The agreed service term and the limited period needed for the return or deletion of data, subject to applicable law.',
        'Data subjects. The organisation’s authorised users, staff, customers, suppliers and business contacts, to the extent involved in the subscribed modules.',
        'Personal data. Business contact and account details, roles and permissions, transaction and operational records, and support or activity records where applicable. The parties must specify any sensitive or children’s data and the applicable lawful basis and safeguards before including it in scope.',
        'Controller rights. Issue and amend lawful documented instructions, request assistance, inspect compliance and decide whether data is returned or permanently deleted at the end of the service.',
      ],
    },
    {
      title: 'Documented instructions and confidentiality',
      paragraphs: [
        'The processor will follow documented instructions, including any instructions on disclosures and transfers, unless applicable law requires another action. Where legally permitted, the processor will inform the controller before carrying out processing required by law. The processor will promptly flag any instruction it reasonably believes conflicts with applicable data protection law.',
        'The processor will restrict access to authorised persons who need the data and are bound by appropriate confidentiality commitments. It will require equivalent commitments from authorised entities that process the data.',
      ],
    },
    {
      title: 'Security and breach notification',
      paragraphs: [
        'The processor will implement and maintain technical and organisational measures appropriate to the risk. The parties will agree a security schedule covering access controls, protective measures for data in transit and storage, separation between organisations, logging, recovery, security testing and incident response.',
        'When the processor becomes aware of a personal data breach affecting data covered by this agreement, it will notify the controller without delay and, where reasonably practicable, within 48 hours. It will provide available details about the nature, affected data, likely effects and response measures, with updates as facts develop. The processor will help the controller fulfil any notification duties to the regulator and affected people.',
      ],
    },
    {
      title: 'Subprocessors and international transfers',
      paragraphs: [
        'The processor must obtain the controller’s prior authorisation before engaging a third party to process the data. Before any new or replacement subprocessor is engaged, the processor will identify its role and location and obtain the authorisation required by the agreement. It will bind each approved subprocessor in writing to the applicable processing, confidentiality, security, deletion and audit obligations. The processor remains responsible to the controller for the subprocessor’s performance.',
        'The processor will document locations and any international transfers in the approved schedule. Transfers require the controller’s documented instructions and compliance with Kenyan requirements for the transfer, including any applicable local processing requirements and lawful safeguards.',
      ],
    },
    {
      title: 'Assistance, audits and inspections',
      paragraphs: [
        'The processor will promptly route relevant rights requests to the controller and reasonably assist with responses, security, breach assessment and notification, data protection impact assessments and regulatory enquiries. It will make available the records and information reasonably necessary to demonstrate compliance.',
        'The controller or its authorised representative may audit and inspect the processing to verify compliance. The parties may agree reasonable arrangements for scheduling and confidentiality that preserve those rights and allow prompt review where required by a regulator or a security incident.',
      ],
    },
    {
      title: 'Return and deletion',
      paragraphs: [
        'At the end of the processing, the processor will follow the controller’s decision to return the data in the agreed format or permanently delete it. After return, the processor will permanently delete remaining copies unless applicable law requires retention. Restricted backups will be protected and deleted according to the agreed schedule. The processor will document any legally required retention and confirm completion on request.',
      ],
    },
    {
      title: 'Agreement schedules and priority',
      paragraphs: [
        'The final order and schedules must identify the parties, dates, privacy and incident contacts, authorised subprocessors and locations, permitted transfers, verified security measures, and the data export and deletion arrangements. Where the main agreement conflicts with this addendum about the processing it covers, this addendum governs, subject to mandatory law.',
      ],
      links: [dataProtectionAct, generalRegulations, contact],
    },
  ],
}

export const legalDocuments = { terms, privacy, dpa }
