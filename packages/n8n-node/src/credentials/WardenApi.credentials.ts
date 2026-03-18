import { ICredentialType, INodeProperties } from 'n8n-workflow';

export class WardenApi implements ICredentialType {
  name = 'wardenApi';
  displayName = 'Warden API';
  documentationUrl = 'https://docs.warden.dev';
  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      description: 'Your Warden org API key. Find it in Settings → API Keys.',
    },
    {
      displayName: 'API URL',
      name: 'apiUrl',
      type: 'string',
      default: 'https://api.warden.dev',
      description: 'Leave as default unless you are self-hosting Warden.',
    },
  ];
}
