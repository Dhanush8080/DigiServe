# Task 7: Student Marks
# Take marks of 5 subjects and calculate Total, Average and Percentage.

sub1 = float(input("Enter marks in Subject 1: "))
sub2 = float(input("Enter marks in Subject 2: "))
sub3 = float(input("Enter marks in Subject 3: "))
sub4 = float(input("Enter marks in Subject 4: "))
sub5 = float(input("Enter marks in Subject 5: "))

total = sub1 + sub2 + sub3 + sub4 + sub5
average = total / 5
percentage = (total / 500) * 100

print("Total Marks:", total)
print("Average:", average)
print("Percentage:", percentage)
