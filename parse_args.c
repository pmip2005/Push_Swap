/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   parse_args.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/18 23:08:33 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Checks one token and adds it at the bottom of A.                     */
/* Fails if it is not a valid int or if it is already in A (duplicate). */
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

/* Splits one argument by spaces ("3 1 2") and adds each token in order. */
/* An empty argument, or one with only spaces, is an error.              */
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

/* Fills A with argv[1..argc-1]; the first number is on top.          */
/* On error it frees A and returns 0. With no arguments it returns 1. */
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
