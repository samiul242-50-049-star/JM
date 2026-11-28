/* ============================================================================
 * File: public/assets/js/constants.js
 * Purpose: Static UI lookup constants (categories, statuses, priorities, and
 *          SQL Explorer menu metadata). Contains zero mock user or case data.
 * Author: [Your Name / DIU ID]
 * ============================================================================ */

export const CASE_CATEGORIES = [
  { value: 'LAND_DISPUTE', label: 'Land Dispute' },
  { value: 'LABOR_RIGHTS', label: 'Labor Rights' },
  { value: 'CONSUMER_FRAUD', label: 'Consumer Fraud' },
  { value: 'CYBER_CRIME', label: 'Cyber Crime' },
  { value: 'FAMILY_LAW', label: 'Family Law' },
  { value: 'DOMESTIC_VIOLENCE', label: 'Domestic Violence' },
  { value: 'CIVIL_CONTRACT', label: 'Civil Contract' },
  { value: 'CRIMINAL_COMPLAINT', label: 'Criminal Complaint' },
  { value: 'ENVIRONMENTAL', label: 'Environmental' },
  { value: 'OTHER', label: 'Other' }
];

export const CASE_STATUSES = ['FILED', 'ASSIGNED', 'IN_PROGRESS', 'SOLVED', 'CLOSED'];
export const CASE_PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];

export const SQL_QUERY_DEFINITIONS = [
  {
    id: 'q1_case_overview',
    title: '1. Multi-Table Case Overview Join (5 Tables)',
    rubricTag: '3+ Table Join',
    description: 'Joins cases, districts, litigant, assigned official, and selected lawyer sorted by priority then age.'
  },
  {
    id: 'q2_district_having',
    title: '2. District Case Counts with HAVING',
    rubricTag: 'GROUP BY + HAVING',
    description: 'Counts total and open cases per district, keeping districts with at least 1 reported case.'
  },
  {
    id: 'q3_top_lawyers',
    title: '3. Top-Rated Verified Lawyers (Leaderboard)',
    rubricTag: 'View + DENSE_RANK',
    description: 'Ranks verified lawyers by average rating, total ratings, and solved cases.'
  },
  {
    id: 'q4_no_interest',
    title: '4. Open Cases with No Interested Lawyers',
    rubricTag: 'NOT EXISTS Subquery',
    description: 'Finds active cases that currently have zero PENDING or SELECTED lawyer interest.'
  },
  {
    id: 'q5_older_than_avg',
    title: '5. Open Cases Older Than Average Open Case',
    rubricTag: 'Scalar Subquery',
    description: 'Identifies open cases whose age exceeds the average age of all open cases.'
  },
  {
    id: 'q6_participants_union',
    title: '6. All Case Participants via UNION',
    rubricTag: 'Set Operation (UNION)',
    description: 'Lists distinct participants across Litigant, Official, and Lawyer roles.'
  },
  {
    id: 'q7_district_except',
    title: '7. Districts With Cases but No Verified Lawyers (EXCEPT)',
    rubricTag: 'Set Operation (EXCEPT)',
    description: 'Highlights districts with active cases that have zero verified lawyers.'
  },
  {
    id: 'q8_monthly_cte_window',
    title: '8. Monthly Resolution Trends (CTE + Window SUM)',
    rubricTag: 'CTE + Window Function',
    description: 'Computes monthly filed/solved counts alongside running cumulative filed cases.'
  },
  {
    id: 'q9_full_text_search',
    title: '9. Ranked Full-Text Search (tsvector + ts_rank)',
    rubricTag: 'GIN Full-Text Search',
    description: 'Searches case titles, categories, and descriptions using PostgreSQL full-text ranking.'
  }
];
