/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   parse_args.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/18 23:08:33 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Valida um token e junta-o ao fundo de A.                               */
/* Falha se nao for um int valido ou se ja existir em A (duplicado).      */
static int	append_token(t_stack *a, const char *text)
{
	int		parsed_value;
	t_node	*node;

	if (!parse_int(text, &parsed_value))
		return (0);
	if (stack_contains(a, parsed_value))
		return (0);
	node = node_new(parsed_value);
	if (!node)
		return (0);
	stack_push_bottom(a, node);
	return (1);
}

/* Divide um argumento por espacos ("3 1 2") e junta cada token por ordem. */
/* Um argumento vazio ou so com espacos e um erro.                         */
static int	append_argument(t_stack *a, const char *argument)
{
	char	**tokens;
	int		i;

	tokens = split_whitespace(argument);
	if (!tokens)
		return (0);
	if (!tokens[0])
		return (free_tokens(tokens), 0);
	i = 0;
	while (tokens[i])
	{
		if (!append_token(a, tokens[i]))
			return (free_tokens(tokens), 0);
		i++;
	}
	return (free_tokens(tokens), 1);
}

/* Preenche A com argv[1..argc-1]; o primeiro numero fica no topo.         */
/* Em erro liberta A e devolve 0. Sem argumentos devolve 1 com A vazia.    */
int	parse_arguments(t_stack *a, int argc, char **argv)
{
	int	i;

	i = 1;
	while (i < argc)
	{
		if (!append_argument(a, argv[i]))
			return (stack_clear(a), 0);
		i++;
	}
	return (1);
}
