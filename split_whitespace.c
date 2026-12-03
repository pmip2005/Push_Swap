/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   split_whitespace.c                                 :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 00:00:53 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Liberta um array de strings terminado em NULL. */
void	free_tokens(char **tokens)
{
	size_t	i;

	if (!tokens)
		return ;
	i = 0;
	while (tokens[i])
		free(tokens[i++]);
	free(tokens);
}

/* Divide text por qualquer espaco em branco (' ', \t, \n, \v, \f, \r).   */
/* Trabalha numa copia para nao alterar o argumento original.            */
char	**split_whitespace(const char *text)
{
	char	*copy;
	char	**tokens;
	size_t	i;

	if (!text)
		return (NULL);
	copy = malloc(ft_strlen(text) + 1);
	if (!copy)
		return (NULL);
	i = 0;
	while (text[i])
	{
		copy[i] = text[i];
		if (text[i] >= 9 && text[i] <= 13)
			copy[i] = ' ';
		i++;
	}
	copy[i] = '\0';
	tokens = ft_split(copy, ' ');
	free(copy);
	return (tokens);
}
