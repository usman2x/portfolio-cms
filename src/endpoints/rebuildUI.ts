import type { Endpoint } from 'payload'

import { isVerifiedStaff } from '@/access/isAdmin'
import { requestUiDeploy } from '@/hooks/uiDeploy'

export const rebuildUIEndpoint: Endpoint = {
  path: '/rebuild-ui',
  method: 'post',
  handler: async (req) => {
    if (!(await isVerifiedStaff(req))) {
      return Response.json({ message: 'Sign in with your authenticator code first.' }, { status: 403 })
    }

    const result = await requestUiDeploy('manual.rebuild', 'manual')
    if (!result.ok) {
      return Response.json({ message: result.message }, { status: 503 })
    }

    return Response.json(
      { message: 'UI rebuild requested. Content will appear after the build completes.' },
      { status: 202 },
    )
  },
}
