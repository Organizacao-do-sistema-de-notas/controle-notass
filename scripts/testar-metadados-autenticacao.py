#!/usr/bin/env python3
"""Verifica somente os metadados das contas no pacote, sem Docker ou dados reais."""
import importlib.util
from pathlib import Path
import unittest
spec = importlib.util.spec_from_file_location('pacote', Path(__file__).with_name('preparar-pacote-windows.py'))
pacote = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pacote)
LEGADO = {'Cliente', 'Contabilidade', 'ClienteNomeAlternativo', 'ProcedimentoCliente', 'HistoricoContabilidadeCliente', 'Pendencia', 'HistoricoPendencia', 'ClienteConfere', 'ContabilidadeConfere', '_prisma_migrations', 'ExcelCompartilhado', 'AnotacaoConhecimento', 'RevisaoAnotacaoConhecimento', 'AcessoRemoto', 'IdeiaSistema', 'ConversaAssistente', 'ConsultaXmlSefaz'}
AUTH = {'Usuario', 'SessaoUsuario', 'LimiteLogin', 'EventoAuditoria'}
def verificar(tabelas):
    pacote.validar_verificacao({'banco': 'controle_notas', 'tabelas': {t: {'quantidade': 0, 'sha256': '0' * 64} for t in tabelas}})
class MetadadosAutenticacao(unittest.TestCase):
    def test_aceita_backup_com_contas_sessoes_e_auditoria(self):
        verificar(LEGADO | AUTH)
    def test_preserva_compatibilidade_com_backup_anterior(self):
        verificar(LEGADO)
    def test_recusa_modulo_de_contas_incompleto(self):
        for tabela in AUTH:
            with self.subTest(tabela=tabela), self.assertRaises(SystemExit):
                verificar((LEGADO | AUTH) - {tabela})
if __name__ == '__main__':
    unittest.main(verbosity=2)
