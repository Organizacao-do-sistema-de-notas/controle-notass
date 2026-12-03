#!/usr/bin/env python3
"""Checks PowerShell orchestration with synthetic files and a mocked Docker CLI."""
import hashlib
import json
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent.parent
PWSH = shutil.which('pwsh')

MOCK = r'''#!/usr/bin/env python3
import hashlib,json,os,pathlib,sys
root=pathlib.Path(os.environ['NOTAS_MOCK_STATE']); files=root/'container'; files.mkdir(exist_ok=True)
args=sys.argv[1:]
with (root/'chamadas.jsonl').open('a') as log: log.write(json.dumps({'args':args,'dockerHost':os.environ.get('DOCKER_HOST')})+'\n')
assert args[:2]==['--host','unix:///var/run/docker.sock'], 'Somente daemon local'
args=args[2:]; assert args.pop(0)=='compose'
while args and args[0].startswith('-'):
    option=args.pop(0); assert option in ['--project-directory','--env-file','-f','-p']; args.pop(0)
cmd=args.pop(0)
def path(remote):
    assert remote.startswith('/tmp/controle-notas-anotacoes-')
    return files/pathlib.PurePosixPath(remote).name
if cmd=='config':
    host='externo.invalid' if os.environ.get('NOTAS_MOCK_DESTINO') else 'db'
    print(json.dumps({'services':{'backend':{'environment':{'DATABASE_URL':'postgresql://controle_notas:'+os.environ['NOTAS_MOCK_PASSWORD']+'@'+host+':5432/controle_notas','CONTROLE_NOTAS_AMBIENTE':'docker-local'}}}}))
elif cmd=='ps':
    if not os.environ.get('NOTAS_MOCK_PARADO'): print('backend-ficticio-1')
elif cmd=='cp':
    source,target=args
    if source.startswith('backend:'): pathlib.Path(target).write_bytes(path(source[8:]).read_bytes())
    else:
        data=pathlib.Path(source).read_bytes(); path(target[8:]).write_bytes(data)
        (root/'hash-copia.txt').write_text(hashlib.sha256(data).hexdigest())
        if os.environ.get('NOTAS_MOCK_FALHA_CP'): sys.exit(41)
elif cmd=='exec':
    assert args[:2]==['-T','backend']; args=args[2:]
    if args[0]=='chmod': pass
    elif args[0]=='rm':
        for name in args[3:]: path(name).unlink(missing_ok=True)
    else:
        assert args[:4]==['npm','run','importar:anotacoes','--']; args=args[4:]
        if os.environ.get('NOTAS_MOCK_FALHA_CLI'): sys.exit(1)
        aplicar='--aplicar' in args
        if aplicar: assert args[args.index('--autor')+1]=='Operador fictício com espaço'
        conflict=bool(os.environ.get('NOTAS_MOCK_CONFLITO'))
        report={'modo':'APLICADO' if aplicar and not conflict else 'SIMULACAO','resumo':{'total':2,'criar':1 if conflict else 2,'preservar':0,'conflitos':1 if conflict else 0}}
        path(args[args.index('--relatorio')+1]).write_text(json.dumps(report))
        print(json.dumps(report))
        if conflict: sys.exit(2)
else: raise AssertionError('Comando não autorizado pelo teste: '+cmd)
'''

@unittest.skipUnless(PWSH and os.name=='posix', 'Exige PowerShell e Linux para os testes de orquestracao.')
class ImportacaoWindows(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='controle notas importacao ps ')
        self.addCleanup(self.temp.cleanup)
        self.folder = Path(self.temp.name)
        self.project = self.folder/'projeto com espacos'
        (self.project/'scripts').mkdir(parents=True)
        shutil.copyfile(ROOT/'scripts/Importar-Anotacoes.ps1', self.project/'scripts/Importar-Anotacoes.ps1')
        self.password = secrets.token_hex(20)
        (self.project/'.env.docker').write_text('COMPOSE_PROJECT_NAME=controle-notas-windows-ficticio\nPOSTGRES_PASSWORD='+self.password+'\n')
        (self.project/'compose.yaml').write_text('services: {}\n')
        self.input = self.folder/'anotações com espaços.json'
        self.input.write_text(json.dumps({'texto':'Dados fictícios e acentuação preservada'},ensure_ascii=False),encoding='utf-8')
        self.tools = self.folder/'tools'; self.tools.mkdir()
        docker=self.tools/'docker'; docker.write_text(MOCK); docker.chmod(0o700)
        self.state=self.folder/'state'; self.state.mkdir()
        self.launcher=self.folder/'executar.ps1'
        self.launcher.write_text('''param([string]$Arquivo, [string]$Autor = '', [switch]$Aplicar)
$PSNativeCommandArgumentPassing = 'Legacy'
$scriptExit = 0
try { & (Join-Path $PSScriptRoot 'projeto com espacos/scripts/Importar-Anotacoes.ps1') -Arquivo $Arquivo -Autor $Autor -Aplicar:$Aplicar }
catch { Write-Host $_.Exception.Message; $scriptExit = 1 }
finally {
  $restored = @{ hostValue = $env:DOCKER_HOST; contextValue = $env:DOCKER_CONTEXT }
  [IO.File]::WriteAllText((Join-Path $PSScriptRoot 'restaurado.json'), ($restored | ConvertTo-Json))
}
exit $scriptExit
''')

    def run_script(self, apply=False, extra=None, autor='Operador fictício com espaço'):
        env=dict(os.environ,PATH=str(self.tools)+os.pathsep+os.environ['PATH'],DOCKER_HOST='tcp://nao-usar.invalid:2375',DOCKER_CONTEXT='contexto-nao-usar',NOTAS_MOCK_STATE=str(self.state),NOTAS_MOCK_PASSWORD=self.password)
        env.update(extra or {})
        command=[PWSH,'-NoLogo','-NoProfile','-File',str(self.launcher),'-Arquivo',str(self.input),'-Autor',autor]
        if apply: command.append('-Aplicar')
        r=subprocess.run(command,cwd=self.folder,env=env,text=True,capture_output=True)
        self.assertNotIn(self.password,r.stdout+r.stderr)
        self.assertEqual(json.loads((self.folder/'restaurado.json').read_text()),{'hostValue':'tcp://nao-usar.invalid:2375','contextValue':'contexto-nao-usar'})
        self.assertTrue(self.input.exists())
        return r

    def calls(self):
        p=self.state/'chamadas.jsonl'
        return [json.loads(s) for s in p.read_text().splitlines()] if p.exists() else []

    def test_previa_legacy_copia_binaria_relatorio_e_limpeza(self):
        r=self.run_script()
        self.assertEqual(r.returncode,0,r.stdout+r.stderr)
        self.assertIn('Simulacao concluida',r.stdout)
        self.assertEqual((self.state/'hash-copia.txt').read_text(),hashlib.sha256(self.input.read_bytes()).hexdigest())
        reports=list((self.project/'backend/importacoes/anotacoes').glob('*.json'))
        self.assertEqual(len(reports),1)
        self.assertEqual(json.loads(reports[0].read_text())['modo'],'SIMULACAO')
        self.assertEqual(reports[0].stat().st_mode & 0o777,0o600)
        self.assertEqual(list((self.state/'container').iterdir()),[])
        self.assertTrue(all(c['dockerHost'] is None for c in self.calls()))
        self.assertFalse(any('--aplicar' in c['args'] for c in self.calls()))
        self.assertFalse(any(v in ['up','stop','migrate'] for c in self.calls() for v in c['args']))

    def test_aplicacao_explicita_encaminha_autor_com_espacos(self):
        r=self.run_script(apply=True)
        self.assertEqual(r.returncode,0,r.stdout+r.stderr)
        self.assertIn('Importacao de anotacoes concluida',r.stdout)
        self.assertTrue(any('--aplicar' in c['args'] for c in self.calls()))
        self.assertEqual(list((self.state/'container').iterdir()),[])

    def test_conflito_preserva_relatorio_e_remove_temporarios(self):
        r=self.run_script(apply=True,extra={'NOTAS_MOCK_CONFLITO':'1'})
        self.assertNotEqual(r.returncode,0)
        self.assertIn('Nenhuma anotacao do lote foi gravada',r.stdout)
        reports=list((self.project/'backend/importacoes/anotacoes').glob('*.json'))
        self.assertEqual(json.loads(reports[0].read_text())['resumo']['conflitos'],1)
        self.assertEqual(list((self.state/'container').iterdir()),[])

    def test_destino_diferente_e_backend_parado_nao_copiam_arquivo(self):
        r=self.run_script(extra={'NOTAS_MOCK_DESTINO':'1'})
        self.assertNotEqual(r.returncode,0); self.assertIn('Destino recusado',r.stdout)
        self.assertFalse(any('cp' in c['args'] for c in self.calls()))
        r=self.run_script(extra={'NOTAS_MOCK_PARADO':'1'})
        self.assertNotEqual(r.returncode,0); self.assertIn('precisa estar em execucao',r.stdout)
        self.assertFalse(any('cp' in c['args'] for c in self.calls()))

    def test_falha_na_copia_e_no_comando_remove_arquivos_proprios(self):
        for flag in ['NOTAS_MOCK_FALHA_CP','NOTAS_MOCK_FALHA_CLI']:
            with self.subTest(falha=flag):
                r=self.run_script(extra={flag:'1'})
                self.assertNotEqual(r.returncode,0)
                self.assertEqual(list((self.state/'container').iterdir()),[])

    def test_aplicar_sem_autor_nao_acessa_docker(self):
        r=self.run_script(apply=True,autor='')
        self.assertNotEqual(r.returncode,0); self.assertIn('Informe -Autor',r.stdout)
        self.assertEqual(self.calls(),[])

if __name__=='__main__': unittest.main(verbosity=2)
