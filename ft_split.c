/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ft_split.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/10/30 18:24:34 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Counts the words split by c and makes the array (plus the NULL). */
/* Returns NULL if s is NULL or if malloc fails.                    */
static char	**allocate_words(const char *s, char c)
{
	int	i;
	int	words;

	if (!s)
		return (NULL);
	words = 0;
	i = 0;
	while (s[i])
	{
		if (s[i] != c && (i == 0 || s[i - 1] == c))
			words++;
		i++;
	}
	return (malloc(sizeof(char *) * (words + 1)));
}

/* Length of the word that starts at s[i]. */
static int	word_len(const char *s, char c, int i)
{
	int	len;

	len = 0;
	while (s[i + len] && s[i + len] != c)
		len++;
	return (len);
}

/* Frees the count words we already made, and the array. */
static void	free_words(char **words, int count)
{
	int	i;

	i = 0;
	while (i < count)
		free(words[i++]);
	free(words);
}

/* Splits s by c. Returns NULL if a malloc fails. */
char	**ft_split(const char *s, char c)
{
	int		i;
	int		len;
	int		count;
	char	**words;

	words = allocate_words(s, c);
	if (!words)
		return (NULL);
	i = 0;
	count = 0;
	while (s[i])
	{
		len = word_len(s, c, i);
		if (len)
		{
			words[count] = ft_substr(s, i, len);
			if (!words[count])
				return (free_words(words, count), NULL);
			count++;
		}
		i += len + (s[i + len] == c);
	}
	words[count] = NULL;
	return (words);
}
