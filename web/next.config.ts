import {existsSync} from 'node:fs'
const routes=['health','bon','bon/confirm','demo/reset','run','draft']
export default {devIndicators:false,env:{AGENT_ROUTES:routes.filter(name=>existsSync('app/api/agents/'+name+'/route.ts')).join(',')}}