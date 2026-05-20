import requests
import json
import os
import re
import time

from urllib.parse import urlparse, parse_qs
from http.server import HTTPServer, BaseHTTPRequestHandler
from dotenv import load_dotenv
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

CLIENT_ID = os.getenv("FATSECRET_CLIENT_ID")
CLIENT_SECRET = os.getenv("FATSECRET_CLIENT_SECRET")

if not CLIENT_ID or not CLIENT_SECRET:
    raise ValueError(
        "As credenciais da API não foram encontradas no arquivo .env! "
        "Verifique se FATSECRET_CLIENT_ID e FATSECRET_CLIENT_SECRET existem."
    )


TOKEN_CACHE = {
    "access_token": None,
    "expires_at": 0
}


def converter_para_json(resposta, nome_chamada):
    """
    Converte a resposta HTTP para JSON e trata erros retornados pela FatSecret.
    """

    print(f"\n--- {nome_chamada} ---")
    print("URL:", resposta.url)
    print("STATUS:", resposta.status_code)
    print("CONTENT-TYPE:", resposta.headers.get("Content-Type"))

    try:
        resposta.raise_for_status()
    except requests.exceptions.HTTPError:
        raise Exception(
            f"Erro HTTP em {nome_chamada}. "
            f"Status: {resposta.status_code}. "
            f"Resposta: {resposta.text}"
        )

    try:
        dados = resposta.json()
    except ValueError:
        raise Exception(
            f"A resposta de {nome_chamada} não veio em JSON. "
            f"Status: {resposta.status_code}. "
            f"Resposta recebida: {resposta.text[:500]}"
        )

    if "error" in dados:
        codigo = dados["error"].get("code")
        mensagem = dados["error"].get("message")

        raise Exception(
            f"Erro da FatSecret em {nome_chamada}. "
            f"Código: {codigo}. "
            f"Mensagem: {mensagem}"
        )

    return dados


def obter_token_fatsecret():
    """
    Gera e reaproveita o token OAuth 2.0 da FatSecret.
    """

    agora = time.time()

    if TOKEN_CACHE["access_token"] and TOKEN_CACHE["expires_at"] > agora:
        return TOKEN_CACHE["access_token"]

    url_token = "https://oauth.fatsecret.com/connect/token"

    dados = {
        "grant_type": "client_credentials",
        "scope": "basic"
    }

    resposta = requests.post(
        url_token,
        auth=(CLIENT_ID, CLIENT_SECRET),
        data=dados,
        headers={
            "Content-Type": "application/x-www-form-urlencoded"
        },
        timeout=20
    )

    dados_token = converter_para_json(resposta, "TOKEN")

    access_token = dados_token.get("access_token")
    expires_in = int(dados_token.get("expires_in", 86400))

    if not access_token:
        raise Exception(
            f"Access token não encontrado na resposta da FatSecret: {dados_token}"
        )

    TOKEN_CACHE["access_token"] = access_token
    TOKEN_CACHE["expires_at"] = agora + expires_in - 60

    return access_token


def numero_float(valor, padrao=0.0):
    """
    Converte valores vindos como string para float com segurança.
    """

    try:
        if valor is None or valor == "":
            return padrao

        return float(valor)

    except (TypeError, ValueError):
        return padrao


def extrair_macros_da_descricao(food_description):
    """
    Extrai macros da descrição retornada por foods.search.

    Exemplo:
    Per 100g - Calories: 89kcal | Fat: 0.33g | Carbs: 22.84g | Protein: 1.09g
    """

    macros = {
        "descricao": "Desconhecida",
        "calorias": 0.0,
        "proteinas": 0.0,
        "carboidratos": 0.0,
        "gorduras": 0.0,
        "fibras": 0.0
    }

    if not food_description:
        return macros

    partes = food_description.split(" - ", 1)

    if partes:
        macros["descricao"] = partes[0].strip()

    calorias = re.search(
        r"Calories:\s*([\d.]+)\s*kcal",
        food_description,
        re.IGNORECASE
    )

    gorduras = re.search(
        r"Fat:\s*([\d.]+)\s*g",
        food_description,
        re.IGNORECASE
    )

    carboidratos = re.search(
        r"Carbs:\s*([\d.]+)\s*g",
        food_description,
        re.IGNORECASE
    )

    proteinas = re.search(
        r"Protein:\s*([\d.]+)\s*g",
        food_description,
        re.IGNORECASE
    )

    fibras = re.search(
        r"Fiber:\s*([\d.]+)\s*g",
        food_description,
        re.IGNORECASE
    )

    if calorias:
        macros["calorias"] = numero_float(calorias.group(1))

    if gorduras:
        macros["gorduras"] = numero_float(gorduras.group(1))

    if carboidratos:
        macros["carboidratos"] = numero_float(carboidratos.group(1))

    if proteinas:
        macros["proteinas"] = numero_float(proteinas.group(1))

    if fibras:
        macros["fibras"] = numero_float(fibras.group(1))

    return macros


def buscar_alimentos(token, alimento):
    """
    Busca alimentos na FatSecret e retorna uma lista de resultados.
    Faz somente UMA chamada para a API por requisição.
    """

    url_busca = "https://platform.fatsecret.com/rest/server.api"

    headers = {
        "Authorization": f"Bearer {token}"
    }

    params_busca = {
        "method": "foods.search",
        "search_expression": alimento,
        "format": "json",
        "max_results": 20
    }

    resposta = requests.get(
        url_busca,
        headers=headers,
        params=params_busca,
        timeout=20
    )

    dados_busca = converter_para_json(resposta, f"BUSCA: {alimento}")

    foods = dados_busca.get("foods", {}).get("food")

    if not foods:
        return []

    if isinstance(foods, dict):
        foods = [foods]

    return foods


def escolher_melhor_alimento(foods):
    """
    Escolhe o melhor alimento da lista.
    Prioriza alimentos Generic.
    """

    if not foods:
        return None

    genericos = [
        food for food in foods
        if food.get("food_type", "").lower() == "generic"
    ]

    if genericos:
        return genericos[0]

    return foods[0]


def montar_objeto_alimento(alimento_pesquisado, food):
    """
    Monta o objeto JSON final para retornar no localhost.
    """

    food_description = food.get("food_description", "")
    macros = extrair_macros_da_descricao(food_description)

    return {
        "alimento_pesquisado": alimento_pesquisado,
        "food_id": food.get("food_id"),
        "nome": food.get("food_name"),
        "tipo": food.get("food_type"),
        "marca": food.get("brand_name"),
        "descricao_original": food_description,
        "url_fatsecret": food.get("food_url"),
        "porcao": {
            "descricao": macros["descricao"]
        },
        "macronutrientes": {
            "calorias": macros["calorias"],
            "proteinas": macros["proteinas"],
            "carboidratos": macros["carboidratos"],
            "gorduras": macros["gorduras"],
            "fibras": macros["fibras"]
        },
        "fonte_dados": "foods.search"
    }


class Servidor(BaseHTTPRequestHandler):

    def enviar_json(self, status, dados):
        self.send_response(status)
        self.send_header("Content-type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()

        resposta = json.dumps(
            dados,
            indent=4,
            ensure_ascii=False
        ).encode("utf-8")

        self.wfile.write(resposta)

    def do_GET(self):
        caminho = urlparse(self.path)

        if caminho.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return

        consulta = parse_qs(caminho.query)
        alimento = consulta.get("food")

        if not alimento:
            self.enviar_json(400, {
                "erro": "Insira o nome do alimento.",
                "exemplo": "http://localhost:8080/?food=banana"
            })
            return

        alimento = alimento[0].strip()

        if not alimento:
            self.enviar_json(400, {
                "erro": "O nome do alimento não pode estar vazio.",
                "exemplo": "http://localhost:8080/?food=banana"
            })
            return

        try:
            token = obter_token_fatsecret()
            alimentos = buscar_alimentos(token, alimento)

            if not alimentos:
                self.enviar_json(404, {
                    "erro": "Alimento não encontrado.",
                    "alimento_pesquisado": alimento
                })
                return

            melhor_alimento = escolher_melhor_alimento(alimentos)
            resposta_final = montar_objeto_alimento(alimento, melhor_alimento)

            self.enviar_json(200, resposta_final)
            return

        except Exception as erro:
            self.enviar_json(500, {
                "erro": "Falha na comunicação com a API FatSecret.",
                "detalhe": str(erro)
            })
            return


PORTA = 8080

servidor_nutricao = HTTPServer(("localhost", PORTA), Servidor)

print("Servidor rodando em:")
print(f"http://localhost:{PORTA}/")
print("Exemplo de uso:")
print(f"http://localhost:{PORTA}/?food=banana")

servidor_nutricao.serve_forever()