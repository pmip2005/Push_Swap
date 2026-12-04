/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   split_whitespace.c                                 :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 00:00:53 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Frees an array of strings that ends with NULL. */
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

/* Splits text by any white space (' ', \t, \n, \v, \f, \r). */
/* It works on a copy, so the real argument does not change. */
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
