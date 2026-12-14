import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class CivicDataForgeApi implements ICredentialType {
	name = 'civicDataForgeApi';

	displayName = 'CivicDataForge API';

	icon: Icon = { light: 'file:cdf.svg', dark: 'file:cdf.svg' };

	documentationUrl = 'https://apify.com/civicdataforge';

	properties: INodeProperties[] = [
		{
			displayName: 'Apify API Token',
			name: 'apifyToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Personal Apify API token from console.apify.com/settings/integrations to run CivicDataForge Actors',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apifyToken}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.apify.com',
			url: '/v2/users/me',
			method: 'GET',
			disableFollowRedirect: true,
		},
	};
}
